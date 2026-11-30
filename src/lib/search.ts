// Orchestration de la recherche : les recommandations des conseillères passent avant l'IA.
import { backend } from './backend';
import { statsAllowed } from './consent';
import { suggestLocally } from './localEngine';
import { canonicalNote, GUIDED_FAMILIES, interpretLocally, noteSimilarity, stripAccents } from './notes';
import type { Alternative, Budget, DiscontinuedPerfume, ResultItem, SearchContext, SearchQuery, SearchResult } from './types';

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

const bySimilarity = (a: ResultItem, b: ResultItem) => b.alternative.similarity_percent - a.alternative.similarity_percent;

async function completeWithAi(
  items: ResultItem[],
  opts: { perfume: DiscontinuedPerfume | null; freeName?: string; notes: string[]; context: SearchContext },
): Promise<{ items: ResultItem[]; aiUsed: boolean; aiNotice: string | null }> {
  const advisorCount = items.filter((i) => i.alternative.source === 'advisor').length;
  if (advisorCount >= MIN_ADVISOR || items.length >= MAX_RESULTS) return { items, aiUsed: false, aiNotice: null };
  const req = {
    perfume: opts.perfume,
    freeName: opts.freeName,
    notes: opts.notes,
    context: opts.context,
    exclude: items.map((i) => ({ name: i.alternative.name, brand: i.alternative.brand })),
    count: Math.max(2, MAX_RESULTS - 1 - items.length),
  };
  let suggestions: Alternative[] = [];
  let aiNotice: string | null = null;
  try {
    suggestions = await backend.aiSuggest(req);
  } catch (e) {
    console.warn('IA indisponible, repli sur le moteur local', e);
    suggestions = suggestLocally(req);
    aiNotice = 'Notre IA est momentanément indisponible : ces suggestions sont calculées à partir des notes olfactives.';
  }
  const seen = new Set(items.map((i) => key(i.alternative)));
  const extra = suggestions.filter((s) => !seen.has(key(s))).map((alternative) => ({ alternative, target: opts.perfume }));
  return { items: [...items, ...extra].slice(0, MAX_RESULTS), aiUsed: extra.length > 0, aiNotice };
}

export function guidedNotes(q: Extract<SearchQuery, { mode: 'guided' }>) {
  const fromFamilies = q.families.flatMap((id) => GUIDED_FAMILIES.find((f) => f.id === id)?.notes ?? []);
  // Les notes choisies à la main comptent davantage : elles passent en premier.
  return [...new Set([...q.notes, ...fromFamilies])];
}

export function describeQuery(q: SearchQuery): string {
  if (q.mode === 'name') return q.text;
  if (q.mode === 'memory') return `« ${q.text.length > 60 ? `${q.text.slice(0, 57)}…` : q.text} »`;
  const fam = q.families.map((id) => GUIDED_FAMILIES.find((f) => f.id === id)?.label).filter(Boolean);
  return `Questionnaire : ${[...fam, ...q.notes].slice(0, 4).join(', ') || 'mes préférences'}`;
}

export async function runSearch(query: SearchQuery): Promise<SearchResult> {
  const perfumes = await backend.listPerfumes();
  const log = (perfumeId: string | null) => {
    if (!statsAllowed()) return;
    const text = query.mode === 'guided' ? guidedNotes(query).join(', ') : query.text;
    backend.logSearch(query.mode, text, perfumeId).catch(() => undefined);
  };

  if (query.mode === 'name') {
    const perfume = (query.perfumeId && perfumes.find((p) => p.id === query.perfumeId)) || findPerfumeByName(perfumes, query.text);
    log(perfume?.id ?? null);
    if (perfume) {
      const alts = await backend.listApprovedAlternatives([perfume.id]);
      const items = alts.map((alternative) => ({ alternative, target: perfume }));
      const advisor = items.filter((i) => i.alternative.source === 'advisor').sort(bySimilarity);
      const aiValidated = items.filter((i) => i.alternative.source === 'ai').sort(bySimilarity);
      const done = await completeWithAi([...advisor, ...aiValidated].slice(0, MAX_RESULTS), { perfume, notes: allNotes(perfume), context: null });
      return { query, matchedPerfume: perfume, interpretedNotes: [], interpretationSummary: null, ...done };
    }
    // Parfum absent de la base : l'IA tente sa chance à partir du nom seul.
    const done = await completeWithAi([], { perfume: null, freeName: query.text, notes: [], context: null });
    return { query, matchedPerfume: null, interpretedNotes: [], interpretationSummary: null, ...done };
  }

  log(null);
  let notes: string[] = [];
  let summary: string | null = null;
  let interpretNotice: string | null = null;
  const context: SearchContext = query.context;
  if (query.mode === 'guided') {
    notes = guidedNotes(query);
  } else {
    try {
      const r = await backend.aiInterpret(query.text);
      notes = [...new Set(r.notes.map(canonicalNote))];
      summary = r.summary;
    } catch (e) {
      console.warn('Interprétation IA indisponible, repli local', e);
      const r = interpretLocally(query.text);
      notes = r.notes;
      summary = r.summary;
      interpretNotice = 'Notre IA est momentanément indisponible : votre souvenir a été traduit avec notre lexique olfactif.';
    }
  }

  if (!notes.length) {
    return { query, matchedPerfume: null, interpretedNotes: [], interpretationSummary: summary, items: [], aiUsed: false, aiNotice: interpretNotice };
  }

  // Parfums disparus les plus proches des notes, puis leurs alternatives validées.
  const scored = perfumes
    .map((p) => ({ p, score: noteSimilarity(notes, allNotes(p)) }))
    .filter((x) => x.score >= 0.34)
    .sort((a, b) => b.score - a.score);
  const best = scored[0]?.score ?? 0;
  const ranked = scored.filter((x) => x.score >= best * 0.7).slice(0, 4);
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
    interpretedNotes: notes,
    interpretationSummary: summary,
    items: done.items,
    aiUsed: done.aiUsed,
    aiNotice: interpretNotice ?? done.aiNotice,
  };
}

// --- Budget ---
export const BUDGETS: { id: Exclude<Budget, null>; label: string; max: number; min: number }[] = [
  { id: 'lt50', label: 'Moins de 50 €', min: 0, max: 50 },
  { id: '50-100', label: '50 à 100 €', min: 50, max: 100 },
  { id: '100-150', label: '100 à 150 €', min: 100, max: 150 },
  { id: 'gt150', label: 'Plus de 150 €', min: 150, max: Infinity },
];

export function fitsBudget(a: Alternative, budget: Budget) {
  if (!budget) return true;
  const b = BUDGETS.find((x) => x.id === budget)!;
  if (a.price_min === null && a.price_max === null) return true;
  const lo = a.price_min ?? a.price_max!;
  const hi = a.price_max ?? a.price_min!;
  return lo <= b.max && hi >= b.min;
}

export function formatPrice(a: Pick<Alternative, 'price_min' | 'price_max'>) {
  const f = (n: number) => `${Math.round(n)} €`;
  if (a.price_min !== null && a.price_max !== null && a.price_min !== a.price_max) return `${Math.round(a.price_min)} à ${f(a.price_max)}`;
  const v = a.price_min ?? a.price_max;
  return v === null ? null : `env. ${f(v)}`;
}

// --- Encodage de la recherche dans l'URL (partageable) ---
export function queryToParams(q: SearchQuery): URLSearchParams {
  const p = new URLSearchParams({ mode: q.mode });
  if (q.mode === 'name') {
    p.set('q', q.text);
    if (q.perfumeId) p.set('id', q.perfumeId);
  } else if (q.mode === 'memory') {
    p.set('q', q.text);
    if (q.context) p.set('pour', q.context === 'gift' ? 'offrir' : 'moi');
  } else {
    if (q.families.length) p.set('familles', q.families.join(','));
    if (q.notes.length) p.set('notes', q.notes.join(','));
    if (q.context) p.set('pour', q.context === 'gift' ? 'offrir' : 'moi');
    if (q.budget) p.set('budget', q.budget);
    if (q.retailers.length) p.set('enseignes', q.retailers.join(','));
  }
  return p;
}

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const ctx = (v: string | null): SearchContext => (v === 'offrir' ? 'gift' : v === 'moi' ? 'self' : null);

export function paramsToQuery(p: URLSearchParams): SearchQuery | null {
  const mode = p.get('mode');
  if (mode === 'name' && p.get('q')) return { mode, text: p.get('q')!, perfumeId: p.get('id') ?? undefined };
  if (mode === 'memory' && p.get('q')) return { mode, text: p.get('q')!, context: ctx(p.get('pour')) };
  if (mode === 'guided' && (p.get('familles') || p.get('notes'))) {
    const budget = p.get('budget') as Budget;
    return {
      mode,
      families: list(p.get('familles')),
      notes: list(p.get('notes')),
      context: ctx(p.get('pour')),
      budget: BUDGETS.some((b) => b.id === budget) ? budget : null,
      retailers: list(p.get('enseignes')),
    };
  }
  return null;
}
