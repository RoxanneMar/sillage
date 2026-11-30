// Données de test (maisons et parfums FICTIFS) : base réduite à 4 parfums disparus, à enrichir par les conseillères.
// Ce fichier alimente le mode démo ET génère supabase/seed.sql (npm run seed:sql).
import type { Alternative, DiscontinuedPerfume } from '../lib/types.ts';

const uid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const perfumeId = (n: number) => uid('d1500000', n);
export const alternativeId = (n: number) => uid('a1700000', n);

const url = (slug: string) => `https://example.com/${slug}`;

export const RETAILERS = ['Sephora', 'Nocibé', 'Marionnaud', 'Galeries Lafayette', 'Parfumeries indépendantes', 'Site de la marque'];

// ---------- Catalogue de parfums actuels (sert au moteur local qui simule l'IA) ----------
export interface CurrentPerfume {
  key: string;
  name: string;
  brand: string;
  brand_url: string;
  notes: string[];
  price: [number, number];
  where: string[];
}

const W = {
  big: ['Sephora', 'Nocibé', 'Marionnaud'],
  lux: ['Galeries Lafayette', 'Site de la marque'],
  niche: ['Parfumeries indépendantes', 'Site de la marque'],
};

export const CURRENT_PERFUMES: CurrentPerfume[] = [
  { key: 'braise', name: 'Braise Lente', brand: 'Atelier Solenne', brand_url: url('atelier-solenne/braise-lente'), notes: ['poivre noir', 'cuir', 'bouleau fumé', 'bois de gaïac', 'vanille'], price: [85, 140], where: W.niche },
  { key: 'bibliotheque', name: 'Bibliothèque Close', brand: 'Maison Albâtre', brand_url: url('maison-albatre/bibliotheque-close'), notes: ['cardamome', 'daim', 'tabac', 'fève tonka', 'cèdre'], price: [62, 98], where: [...W.big, 'Site de la marque'] },
  { key: 'selle', name: 'Selle Fauve', brand: 'Oriane Paris', brand_url: url('oriane-paris/selle-fauve'), notes: ['safran', 'cuir', 'labdanum', 'bouleau fumé', 'musc'], price: [120, 190], where: W.lux },
  { key: 'tabac-miel', name: 'Tabac Miel', brand: 'Maison Albâtre', brand_url: url('maison-albatre/tabac-miel'), notes: ['cannelle', 'tabac', 'miel', 'fève tonka'], price: [58, 92], where: W.big },
  { key: 'ambre-nu', name: 'Ambre Nu', brand: 'Maison Lumen', brand_url: url('maison-lumen/ambre-nu'), notes: ['bergamote', 'labdanum', 'ambre', 'benjoin', 'vanille'], price: [48, 79], where: [...W.big, 'Site de la marque'] },
  { key: 'nuit-doree', name: 'Nuit Dorée', brand: 'Parfums Hélios', brand_url: url('parfums-helios/nuit-doree'), notes: ['mandarine', 'rose', 'ambre', 'labdanum', 'vanille'], price: [72, 115], where: ['Sephora', 'Galeries Lafayette'] },
  { key: 'soie-ambree', name: 'Soie Ambrée', brand: 'Nuances Paris', brand_url: url('nuances-paris/soie-ambree'), notes: ['cardamome', 'ambre', 'fève tonka', 'santal'], price: [39, 64], where: ['Nocibé', 'Marionnaud'] },
  { key: 'epices-ambre', name: 'Épices Ambrées', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/epices-ambrees'), notes: ['cardamome', 'cannelle', 'clou de girofle', 'ambre', 'benjoin'], price: [95, 150], where: W.niche },
  { key: 'iris-gris', name: 'Iris Gris Perle', brand: 'Maison Albâtre', brand_url: url('maison-albatre/iris-gris-perle'), notes: ['poivre rose', 'iris', 'violette', 'musc', 'cèdre'], price: [68, 110], where: [...W.big, 'Site de la marque'] },
  { key: 'poudre-riz', name: 'Poudre de Riz', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/poudre-de-riz'), notes: ['iris', 'héliotrope', 'riz', 'musc blanc', 'vanille'], price: [88, 135], where: W.niche },
  { key: 'pollen', name: 'Pollen Doux', brand: 'Maison Lumen', brand_url: url('maison-lumen/pollen-doux'), notes: ['mimosa', 'violette', 'miel', 'musc blanc'], price: [45, 72], where: ['Sephora', 'Nocibé'] },
  { key: 'soleil-hiver', name: "Soleil d'Hiver", brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/soleil-d-hiver'), notes: ['mandarine', 'mimosa', 'amande', 'héliotrope', 'musc'], price: [76, 118], where: W.niche },
  { key: 'creme-vanille', name: 'Crème de Vanille', brand: 'Maison Ysaline', brand_url: url('maison-ysaline/creme-de-vanille'), notes: ['amande', 'héliotrope', 'vanille', 'fève tonka'], price: [35, 58], where: W.big },
  { key: 'the-pluie', name: 'Thé sous la Pluie', brand: 'Atelier Solenne', brand_url: url('atelier-solenne/the-sous-la-pluie'), notes: ['bergamote', 'thé vert', 'jasmin', 'musc blanc'], price: [70, 110], where: W.niche },
  { key: 'rivage', name: 'Rivage Blanc', brand: 'Nuances Paris', brand_url: url('nuances-paris/rivage-blanc'), notes: ['néroli', 'notes marines', "fleur d'oranger", 'musc blanc'], price: [42, 68], where: ['Nocibé', 'Marionnaud', 'Site de la marque'] },
  { key: 'figuier', name: 'Ombre de Figuier', brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/ombre-de-figuier'), notes: ['feuille de figuier', 'figue', 'lait', 'cèdre'], price: [78, 120], where: W.niche },
  { key: 'patch-noir', name: 'Patchouli Noir', brand: 'Oriane Paris', brand_url: url('oriane-paris/patchouli-noir'), notes: ['bergamote', 'patchouli', 'cacao', 'ambre', 'vanille'], price: [110, 175], where: W.lux },
  { key: 'cathedrale', name: 'Cathédrale', brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/cathedrale'), notes: ['poivre noir', 'encens', 'myrrhe', 'cèdre', 'labdanum'], price: [92, 145], where: W.niche },
  { key: 'rose-velours', name: 'Rose Velours', brand: 'Maison Lumen', brand_url: url('maison-lumen/rose-velours'), notes: ['cassis', 'rose', 'géranium', 'patchouli', 'mousse de chêne'], price: [55, 89], where: [...W.big] },
  { key: 'vetiver-pluie', name: 'Vétiver de Pluie', brand: 'Maison Albâtre', brand_url: url('maison-albatre/vetiver-de-pluie'), notes: ['pamplemousse', 'poivre noir', 'vétiver', 'cèdre'], price: [60, 95], where: [...W.big, 'Site de la marque'] },
  { key: 'nuage-lacte', name: 'Nuage Lacté', brand: 'Maison Ysaline', brand_url: url('maison-ysaline/nuage-lacte'), notes: ['poire', 'riz', 'lait', 'musc blanc', 'santal'], price: [38, 62], where: W.big },
  { key: 'lin-frais', name: 'Lin Frais', brand: 'Nuances Paris', brand_url: url('nuances-paris/lin-frais'), notes: ['bergamote', 'muguet', 'ambrette', 'musc blanc'], price: [32, 52], where: ['Nocibé', 'Marionnaud'] },
];

const C = Object.fromEntries(CURRENT_PERFUMES.map((p) => [p.key, p]));

// ---------- Parfums disparus (base de test : 4 fiches) ----------
type P = Omit<DiscontinuedPerfume, 'status' | 'created_by' | 'image_url'>;
const perfumes: P[] = [
  { id: perfumeId(1), name: "Cuir d'Automne", brand: 'Atelier Morvan', year_discontinued: 2019,
    description: "Un cuir fumé et chaleureux, comme un vieux fauteuil près d'un feu de cheminée. Très apprécié pour sa douceur vanillée en fond, qui arrondissait le côté fumé.",
    notes_top: ['poivre noir', 'bergamote'], notes_heart: ['cuir', 'tabac'], notes_base: ['bouleau fumé', 'vanille', 'bois de gaïac'] },
  { id: perfumeId(2), name: 'Ambre de Minuit', brand: 'Maison Verlaine', year_discontinued: 2014,
    description: "Un ambré enveloppant et lumineux, d'abord pétillant d'agrumes puis rond et résineux. Le parfum « pull en cachemire » par excellence.",
    notes_top: ['bergamote', 'mandarine'], notes_heart: ['rose', 'labdanum'], notes_base: ['ambre', 'vanille', 'benjoin'] },
  { id: perfumeId(3), name: 'Iris Poudré N°7', brand: 'Parfums Delacroix', year_discontinued: null,
    description: "Reformulé en 2018 : la version d'origine, plus poudrée, a disparu. Un iris rétro qui évoque le poudrier et le rouge à lèvres d'une grand-mère élégante.",
    notes_top: ['poivre rose', 'mandarine'], notes_heart: ['iris', 'violette', 'héliotrope'], notes_base: ['musc', 'cèdre', 'vanille'] },
  { id: perfumeId(4), name: "Mimosa d'Hiver", brand: "Les Jardins d'Aliénor", year_discontinued: 2018,
    description: "Une brassée de mimosa poudré et amandé, un rayon de soleil en plein février.",
    notes_top: ['mandarine'], notes_heart: ['mimosa', 'violette'], notes_base: ['amande', 'héliotrope', 'musc'] },
];

export const SEED_PERFUMES: DiscontinuedPerfume[] = perfumes.map((p) => ({ ...p, image_url: null, status: 'approved', created_by: null }));

// ---------- Alternatives proposées par des conseillères ----------
type Seed = [n: number, perfume: number, current: string, percent: number, explanation: string, advisor: string, endorsements: number, status?: Alternative['status']];

const seeds: Seed[] = [
  [1, 1, 'braise', 88, "Même fond de cuir fumé et de bois brûlé, avec la vanille qui arrondit le tout. Un peu plus poivré en tête.", 'Camille, conseillère à Lyon', 3],
  [2, 1, 'bibliotheque', 76, "Plus doux et moins fumé : un cuir velours (daim) et du tabac blond. Idéal si vous aimiez surtout le côté réconfortant.", 'Nadia, conseillère à Bordeaux', 1],
  [3, 1, 'selle', 71, "Le cuir le plus fidèle, mais plus sec et plus animal ; moins de vanille en fond.", 'Camille, conseillère à Lyon', 0],
  [4, 2, 'ambre-nu', 91, "Presque la même construction : bergamote en ouverture puis un ambre résineux et vanillé très enveloppant.", 'Sophie, conseillère à Paris', 4],
  [5, 2, 'nuit-doree', 82, "Même fond ambré et vanillé, avec une rose un peu plus présente au cœur.", 'Inès, conseillère à Nantes', 2],
  [6, 2, 'soie-ambree', 74, "Plus moderne et plus boisé (santal), légèrement épicé de cardamome en tête. Le plus abordable.", 'Sophie, conseillère à Paris', 0],
  [7, 3, 'iris-gris', 86, "Même iris poudré et violette, sur un fond musqué boisé. Un peu plus froid et poivré en ouverture.", 'Hélène, conseillère à Lille', 2],
  [8, 3, 'poudre-riz', 80, "Plus doux et plus gourmand : l'iris et l'héliotrope sont enrobés de riz et de vanille.", 'Nadia, conseillère à Bordeaux', 1],
  // Mimosa d'Hiver n'a qu'une contribution en attente : la démo montre le relais de l'IA.
  [9, 4, 'soleil-hiver', 86, "Même mimosa amandé et poudré par l'héliotrope, avec une touche de mandarine.", 'Nadia, conseillère à Bordeaux', 0, 'pending'],
  [10, 1, 'tabac-miel', 64, "Plutôt pour ceux qui aimaient le tabac : moins de cuir, plus de miel.", 'Inès, conseillère à Nantes', 0, 'pending'],
];

export const SEED_ALTERNATIVES: Alternative[] = seeds.map(([n, p, key, percent, explanation, advisor, endorsements, status]) => {
  const cur = C[key];
  const target = SEED_PERFUMES.find((x) => x.id === perfumeId(p))!;
  const targetNotes = new Set([...target.notes_top, ...target.notes_heart, ...target.notes_base]);
  return {
    id: alternativeId(n),
    discontinued_perfume_id: perfumeId(p),
    name: cur.name,
    brand: cur.brand,
    similarity_percent: percent,
    explanation,
    common_notes: cur.notes.filter((x) => targetNotes.has(x)),
    brand_url: cur.brand_url,
    image_url: null,
    price_min: cur.price[0],
    price_max: cur.price[1],
    where_to_buy: cur.where,
    source: 'advisor',
    status: status ?? 'approved',
    contributor_id: null,
    contributor_name: advisor,
    endorsement_count: endorsements,
    created_at: new Date(Date.UTC(2026, 10, 1 + n)).toISOString(),
  };
});
