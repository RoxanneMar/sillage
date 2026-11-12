// Orchestration de la recherche : les recommandations des conseillères passent TOUJOURS avant l'IA.
import { backend } from './backend';
import { suggestLocally } from './localEngine';
import { canonicalNote, interpretLocally, noteSimilarity, stripAccents } from './notes';
import type { Alternative, DiscontinuedPerfume, ResultItem, SearchContext, SearchQuery, SearchResult } from './types';

const MAX_RESULTS = 5;
/** En dessous de ce nombre de recommandations conseillères, l'IA complète. */
const MIN_ADVISOR = 3;

export const allNotes = (p: DiscontinuedPerfume) => [...p.notes_top, ...p.notes_heart, ...p.notes_base];

export function findPerfumeByName(perfumes: DiscontinuedPerfume[], text: string) {
  const q = stripAccents(text.trim());
  if (!q) return null;
  return (
    perfumes.find((p) => stripAccents(p.name) === q) ??
    perfumes.find((p) => stripAccents(`${p.name} ${p.brand}`).includes(q)) ??
    perfumes.find((p) => q.includes(stripAccents(p.name))) ??
    null
  );
}

const key = (a: Pick<Alternative, 'name' | 'brand'>) => `${a.name}|${a.brand}`.toLowerCase();

function rankAdvisorFirst(items: ResultItem[]) {
  // Conseillères d'abord, puis suggestions IA validées ; à l'intérieur, par ressemblance.
  return items.sort((a, b) => {
    if (a.alternative.source !== b.alternative.source) return a.alternative.source === 'advisor' ? -1 : 1;
    return b.alternative.similarity_percent - a.alternative.similarity_percent;
  });
}

async function completeWithAi(
  items: ResultItem[],
  opts: { perfume: DiscontinuedPerfume | null; freeName?: string; notes: string[]; context: SearchContext },
): Promise<{ items: ResultItem[]; aiUsed: boolean; aiNotice: string | null }> {
  const advisorCount = items.filter((i) => i.alternative.source === 'advisor').length;
  if (advisorCount >= MIN_ADVISOR || items.length >= MAX_RESULTS) return { items, aiUsed: false, aiNotice: null };
  const count = Math.max(2, MAX_RESULTS - 1 - items.length);
  const req = {
    perfume: opts.perfume,
    freeName: opts.freeName,
    notes: opts.notes,
    context: opts.context,
    exclude: items.map((i) => ({ name: i.alternative.name, brand: i.alternative.brand })),
    count,
  };
  let suggestions: Alternative[] = [];
  let aiNotice: string | null = null;
  try {
    suggestions = await backend.aiSuggest(req);
  } catch (e) {
    console.warn('IA indisponible, repli sur le moteur local', e);
    suggestions = suggestLocally(req);
    aiNotice = "Notre IA est momentanément indisponible : ces suggestions sont calculées à partir des notes olfactives.";
  }
  const seen = new Set(items.map((i) => key(i.alternative)));
  const extra = suggestions.filter((s) => !seen.has(key(s))).map((alternative) => ({ alternative, target: opts.perfume }));
  return { items: [...items, ...extra].slice(0, MAX_RESULTS), aiUsed: extra.length > 0, aiNotice };
}

export async function runSearch(query: SearchQuery): Promise<SearchResult> {
  const perfumes = await backend.listPerfumes();
  const logText = query.mode === 'notes' ? query.notes.join(', ') : query.text;
  backend.logSearch(query.mode, logText).catch(() => undefined);

  if (query.mode === 'name') {
    const perfume = (query.perfumeId && perfumes.find((p) => p.id === query.perfumeId)) || findPerfumeByName(perfumes, query.text);
    if (perfume) {
      const alts = await backend.listApprovedAlternatives([perfume.id]);
      const items = rankAdvisorFirst(alts.map((alternative) => ({ alternative, target: perfume }))).slice(0, MAX_RESULTS);
      const done = await completeWithAi(items, { perfume, notes: allNotes(perfume), context: null });
      return { query, matchedPerfume: perfume, interpretedNotes: [], interpretationSummary: null, ...done };
    }
    // Parfum absent de la base : l'IA tente sa chance à partir du nom seul.
    const done = await completeWithAi([], { perfume: null, freeName: query.text, notes: [], context: null });
    return { query, matchedPerfume: null, interpretedNotes: [], interpretationSummary: null, ...done };
  }

  let notes: string[] = [];
  let summary: string | null = null;
  let interpretNotice: string | null = null;
  let context: SearchContext = null;
  if (query.mode === 'notes') {
    notes = query.notes;
  } else {
    context = query.context;
    try {
      const r = await backend.aiInterpret(query.text);
      notes = [...new Set(r.notes.map(canonicalNote))];
      summary = r.summary;
    } catch (e) {
      console.warn('Interprétation IA indisponible, repli local', e);
      const r = interpretLocally(query.text);
      notes = r.notes;
      summary = r.summary;
      interpretNotice = "Notre IA est momentanément indisponible : votre souvenir a été traduit avec notre lexique olfactif.";
    }
  }

  if (!notes.length) {
    return { query, matchedPerfume: null, interpretedNotes: [], interpretationSummary: summary, items: [], aiUsed: false, aiNotice: interpretNotice };
  }

  // Parfums disparus les plus proches des notes, puis leurs alternatives validées.
  const ranked = perfumes
    .map((p) => ({ p, score: noteSimilarity(notes, allNotes(p)) }))
    .filter((x) => x.score >= 0.34)
    .sort((a, b) => b.score - a.score);
  // On ne garde que les parfums vraiment proches du meilleur résultat.
  const best = ranked[0]?.score ?? 0;
  ranked.splice(0, ranked.length, ...ranked.filter((x) => x.score >= best * 0.7).slice(0, 4));
  const byId = new Map(ranked.map((r) => [r.p.id, r]));
  const alts = ranked.length ? await backend.listApprovedAlternatives(ranked.map((r) => r.p.id)) : [];
  const seen = new Set<string>();
  const items = alts
    .map((alternative) => {
      const r = byId.get(alternative.discontinued_perfume_id ?? '')!;
      return { item: { alternative, target: r.p }, weight: r.score * alternative.similarity_percent + (alternative.source === 'advisor' ? 1000 : 0) };
    })
    .sort((a, b) => b.weight - a.weight)
    .map((x) => x.item)
    .filter((i) => {
      const k = key(i.alternative);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, MAX_RESULTS);

  const done = await completeWithAi(items, { perfume: null, notes, context });
  return {
    query,
    matchedPerfume: null,
    interpretedNotes: query.mode === 'memory' ? notes : [],
    interpretationSummary: summary,
    items: done.items,
    aiUsed: done.aiUsed,
    aiNotice: interpretNotice ?? done.aiNotice,
  };
}

// --- Encodage de la recherche dans l'URL (partageable) ---
export function queryToParams(q: SearchQuery): URLSearchParams {
  const p = new URLSearchParams({ mode: q.mode });
  if (q.mode === 'name') {
    p.set('q', q.text);
    if (q.perfumeId) p.set('id', q.perfumeId);
  } else if (q.mode === 'notes') p.set('notes', q.notes.join(','));
  else {
    p.set('q', q.text);
    if (q.context) p.set('pour', q.context === 'gift' ? 'offrir' : 'moi');
  }
  return p;
}

export function paramsToQuery(p: URLSearchParams): SearchQuery | null {
  const mode = p.get('mode');
  if (mode === 'name' && p.get('q')) return { mode, text: p.get('q')!, perfumeId: p.get('id') ?? undefined };
  if (mode === 'notes' && p.get('notes')) return { mode, notes: p.get('notes')!.split(',').filter(Boolean) };
  if (mode === 'memory' && p.get('q')) {
    const pour = p.get('pour');
    return { mode, text: p.get('q')!, context: pour === 'offrir' ? 'gift' : pour === 'moi' ? 'self' : null };
  }
  return null;
}
