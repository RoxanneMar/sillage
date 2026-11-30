// Moteur local de secours : simule la brique IA quand Supabase / l'IA ne sont pas disponibles.
// Les résultats sont TOUJOURS étiquetés "Suggestion IA" (source: 'ai'), jamais comme venant d'une conseillère.
import { CURRENT_PERFUMES } from '../data/seed';
import type { AiSuggestRequest, Alternative } from './types';
import { dominantFamily, familyOf, joinFr, noteSimilarity, normalizeNote } from './notes';

const FAMILY_ADJ: Record<string, string> = {
  agrume: 'plus hespéridé', aromatique: 'plus aromatique', vert: 'plus vert', floral: 'plus fleuri', poudré: 'plus poudré',
  fruité: 'plus fruité', épicé: 'plus épicé', boisé: 'plus boisé', ambré: 'plus ambré', gourmand: 'plus gourmand',
  cuir: 'plus cuiré', musqué: 'plus musqué', marin: 'plus marin', chypré: 'plus chypré',
};

export function suggestLocally(req: AiSuggestRequest): Alternative[] {
  const target = req.perfume
    ? [...req.perfume.notes_top, ...req.perfume.notes_heart, ...req.perfume.notes_base]
    : req.notes;
  if (!target.length) return [];
  const excluded = new Set(req.exclude.map((e) => `${e.name}|${e.brand}`.toLowerCase()));
  const targetSet = new Set(target.map(normalizeNote));

  return CURRENT_PERFUMES.filter((p) => !excluded.has(`${p.name}|${p.brand}`.toLowerCase()))
    .map((p) => ({ p, score: (noteSimilarity(target, p.notes) + noteSimilarity(p.notes, target)) / 2 }))
    .filter((x) => x.score > 0.18)
    .sort((a, b) => b.score - a.score)
    .slice(0, req.count)
    .map(({ p, score }, i) => {
      const common = p.notes.filter((n) => targetSet.has(n));
      const extra = p.notes.filter((n) => !targetSet.has(n));
      const extraFamily = dominantFamily(extra);
      const percent = Math.round(Math.min(84, 38 + score * 55));
      const parts: string[] = [];
      if (common.length) parts.push(`Partage ${common.length > 1 ? 'les notes' : 'la note'} ${joinFr(common.slice(0, 3))}`);
      else parts.push(`Même famille olfactive (${familyOf(target[0]) ?? 'proche'})`);
      if (extraFamily && FAMILY_ADJ[extraFamily]) parts.push(`en un peu ${FAMILY_ADJ[extraFamily]}`);
      return {
        id: `ai-local-${Date.now()}-${i}`,
        discontinued_perfume_id: req.perfume?.id ?? null,
        name: p.name,
        brand: p.brand,
        similarity_percent: percent,
        explanation: `${parts.join(', ')}.`,
        common_notes: common,
        brand_url: p.brand_url,
        image_url: null,
        price_min: p.price[0],
        price_max: p.price[1],
        where_to_buy: p.where,
        endorsement_count: 0,
        source: 'ai',
        status: 'approved',
        contributor_id: null,
        contributor_name: null,
        created_at: new Date().toISOString(),
        uncertain: percent < 65,
      } satisfies Alternative;
    });
}
