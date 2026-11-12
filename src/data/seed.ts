// Données d'exemple (maisons et parfums FICTIFS) pour une démo crédible.
// Ce fichier alimente le mode démo ET génère supabase/seed.sql (npm run seed:sql).
import type { Alternative, DiscontinuedPerfume } from '../lib/types.ts';

const uid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const perfumeId = (n: number) => uid('d1500000', n);
export const alternativeId = (n: number) => uid('a1700000', n);

const url = (slug: string) => `https://example.com/${slug}`;

// ---------- Parfums actuels (catalogue de référence) ----------
export interface CurrentPerfume {
  key: string;
  name: string;
  brand: string;
  brand_url: string;
  notes: string[];
}

export const CURRENT_PERFUMES: CurrentPerfume[] = [
  { key: 'braise', name: 'Braise Lente', brand: 'Atelier Solenne', brand_url: url('atelier-solenne/braise-lente'), notes: ['poivre noir', 'cuir', 'bouleau fumé', 'bois de gaïac', 'vanille'] },
  { key: 'bibliotheque', name: 'Bibliothèque Close', brand: 'Maison Albâtre', brand_url: url('maison-albatre/bibliotheque-close'), notes: ['cardamome', 'daim', 'tabac', 'fève tonka', 'cèdre'] },
  { key: 'selle', name: 'Selle Fauve', brand: 'Oriane Paris', brand_url: url('oriane-paris/selle-fauve'), notes: ['safran', 'cuir', 'labdanum', 'bouleau fumé', 'musc'] },
  { key: 'ambre-nu', name: 'Ambre Nu', brand: 'Maison Lumen', brand_url: url('maison-lumen/ambre-nu'), notes: ['bergamote', 'labdanum', 'ambre', 'benjoin', 'vanille'] },
  { key: 'nuit-doree', name: 'Nuit Dorée', brand: 'Parfums Hélios', brand_url: url('parfums-helios/nuit-doree'), notes: ['mandarine', 'rose', 'ambre', 'labdanum', 'vanille'] },
  { key: 'soie-ambree', name: 'Soie Ambrée', brand: 'Nuances Paris', brand_url: url('nuances-paris/soie-ambree'), notes: ['cardamome', 'ambre', 'fève tonka', 'santal'] },
  { key: 'iris-gris', name: 'Iris Gris Perle', brand: 'Maison Albâtre', brand_url: url('maison-albatre/iris-gris-perle'), notes: ['poivre rose', 'iris', 'violette', 'musc', 'cèdre'] },
  { key: 'poudre-riz', name: 'Poudre de Riz', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/poudre-de-riz'), notes: ['iris', 'héliotrope', 'riz', 'musc blanc', 'vanille'] },
  { key: 'the-pluie', name: 'Thé sous la Pluie', brand: 'Atelier Solenne', brand_url: url('atelier-solenne/the-sous-la-pluie'), notes: ['bergamote', 'thé vert', 'jasmin', 'musc blanc'] },
  { key: 'matin-clair', name: 'Matin Clair', brand: 'Maison Lumen', brand_url: url('maison-lumen/matin-clair'), notes: ['citron', 'thé vert', 'muguet', 'musc blanc', 'cèdre'] },
  { key: 'figuier', name: 'Ombre de Figuier', brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/ombre-de-figuier'), notes: ['feuille de figuier', 'figue', 'lait', 'cèdre'] },
  { key: 'sieste', name: 'Sieste Verte', brand: 'Parfums Hélios', brand_url: url('parfums-helios/sieste-verte'), notes: ['bergamote', 'galbanum', 'feuille de figuier', 'santal'] },
  { key: 'patch-noir', name: 'Patchouli Noir', brand: 'Oriane Paris', brand_url: url('oriane-paris/patchouli-noir'), notes: ['bergamote', 'patchouli', 'cacao', 'ambre', 'vanille'] },
  { key: 'terre-cacao', name: 'Terre de Cacao', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/terre-de-cacao'), notes: ['poivre rose', 'cacao', 'patchouli', 'fève tonka'] },
  { key: 'rivage', name: 'Rivage Blanc', brand: 'Nuances Paris', brand_url: url('nuances-paris/rivage-blanc'), notes: ['néroli', 'notes marines', "fleur d'oranger", 'musc blanc'] },
  { key: 'orangeraie', name: "L'Orangeraie", brand: 'Maison Ysaline', brand_url: url('maison-ysaline/orangeraie'), notes: ['bergamote', 'néroli', "fleur d'oranger", 'ambrette'] },
  { key: 'creme-vanille', name: 'Crème de Vanille', brand: 'Maison Ysaline', brand_url: url('maison-ysaline/creme-de-vanille'), notes: ['amande', 'héliotrope', 'vanille', 'fève tonka'] },
  { key: 'tonka-velours', name: 'Tonka Velours', brand: 'Parfums Hélios', brand_url: url('parfums-helios/tonka-velours'), notes: ['amande', 'fève tonka', 'vanille', 'santal'] },
  { key: 'cathedrale', name: 'Cathédrale', brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/cathedrale'), notes: ['poivre noir', 'encens', 'myrrhe', 'cèdre', 'labdanum'] },
  { key: 'oud-encens', name: 'Oud & Encens', brand: 'Oriane Paris', brand_url: url('oriane-paris/oud-encens'), notes: ['safran', 'encens', 'oud', 'rose'] },
  { key: 'rose-velours', name: 'Rose Velours', brand: 'Maison Lumen', brand_url: url('maison-lumen/rose-velours'), notes: ['cassis', 'rose', 'géranium', 'patchouli', 'mousse de chêne'] },
  { key: 'jardin-anciennes', name: 'Jardin des Anciennes', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/jardin-des-anciennes'), notes: ['rose', 'clou de girofle', 'géranium', 'musc'] },
  { key: 'vetiver-pluie', name: 'Vétiver de Pluie', brand: 'Maison Albâtre', brand_url: url('maison-albatre/vetiver-de-pluie'), notes: ['pamplemousse', 'poivre noir', 'vétiver', 'cèdre'] },
  { key: 'gris-ardoise', name: 'Gris Ardoise', brand: 'Nuances Paris', brand_url: url('nuances-paris/gris-ardoise'), notes: ['gingembre', 'vétiver', 'cèdre', 'musc'] },
  { key: 'nuage-lacte', name: 'Nuage Lacté', brand: 'Maison Ysaline', brand_url: url('maison-ysaline/nuage-lacte'), notes: ['poire', 'riz', 'lait', 'musc blanc', 'santal'] },
  { key: 'chypre-moderne', name: 'Chypre Sépia', brand: 'Atelier Solenne', brand_url: url('atelier-solenne/chypre-sepia'), notes: ['bergamote', 'jasmin', 'mousse de chêne', 'patchouli', 'cuir'] },
  { key: 'feuille-or', name: "Feuille d'Or", brand: 'Parfums Hélios', brand_url: url('parfums-helios/feuille-d-or'), notes: ['pêche', 'jasmin', 'mousse de chêne', 'patchouli'] },
  { key: 'soleil-hiver', name: "Soleil d'Hiver", brand: 'Les Ateliers Corbières', brand_url: url('ateliers-corbieres/soleil-d-hiver'), notes: ['mandarine', 'mimosa', 'amande', 'héliotrope', 'musc'] },
  { key: 'pollen', name: 'Pollen Doux', brand: 'Maison Lumen', brand_url: url('maison-lumen/pollen-doux'), notes: ['mimosa', 'violette', 'miel', 'musc blanc'] },
  { key: 'tabac-miel', name: 'Tabac Miel', brand: 'Maison Albâtre', brand_url: url('maison-albatre/tabac-miel'), notes: ['cannelle', 'tabac', 'miel', 'fève tonka'] },
  { key: 'epices-ambre', name: 'Épices Ambrées', brand: 'Studio Ambroise', brand_url: url('studio-ambroise/epices-ambrees'), notes: ['cardamome', 'cannelle', 'clou de girofle', 'ambre', 'benjoin'] },
  { key: 'lin-frais', name: 'Lin Frais', brand: 'Nuances Paris', brand_url: url('nuances-paris/lin-frais'), notes: ['bergamote', 'muguet', 'ambrette', 'musc blanc'] },
];

const C = Object.fromEntries(CURRENT_PERFUMES.map((p) => [p.key, p]));

// ---------- Parfums disparus ----------
type P = Omit<DiscontinuedPerfume, 'status' | 'created_by' | 'image_url'>;
const perfumes: P[] = [
  { id: perfumeId(1), name: "Cuir d'Automne", brand: 'Atelier Morvan', year_discontinued: 2019,
    description: "Un cuir fumé et chaleureux, comme un vieux fauteuil près d'un feu de cheminée. Très apprécié pour sa douceur vanillée en fond, qui arrondissait le côté fumé.",
    notes_top: ['poivre noir', 'bergamote'], notes_heart: ['cuir', 'tabac'], notes_base: ['bouleau fumé', 'vanille', 'bois de gaïac'] },
  { id: perfumeId(2), name: 'Ambre de Minuit', brand: 'Maison Verlaine', year_discontinued: 2014,
    description: "Un ambré enveloppant et lumineux, d'abord pétillant d'agrumes puis rond et résineux. Le parfum « pull en cachemire » par excellence.",
    notes_top: ['bergamote', 'mandarine'], notes_heart: ['rose', 'labdanum'], notes_base: ['ambre', 'vanille', 'benjoin'] },
  { id: perfumeId(3), name: 'Iris Poudré N°7', brand: 'Parfums Delacroix', year_discontinued: 2011,
    description: "Un iris poudré et rétro, évoquant le poudrier et le rouge à lèvres d'une grand-mère élégante. Sillage discret, très proche de la peau.",
    notes_top: ['poivre rose', 'mandarine'], notes_heart: ['iris', 'violette', 'héliotrope'], notes_base: ['musc', 'cèdre', 'vanille'] },
  { id: perfumeId(4), name: 'Fleur de Thé Blanc', brand: 'Maison Ondine', year_discontinued: 2016,
    description: "Une eau fraîche et sereine autour du thé vert et d'un jasmin transparent. Un parfum de bien-être, propre et apaisant.",
    notes_top: ['bergamote', 'citron'], notes_heart: ['thé vert', 'jasmin'], notes_base: ['musc blanc', 'cèdre'] },
  { id: perfumeId(5), name: 'Figue Solaire', brand: "Les Jardins d'Aliénor", year_discontinued: 2020,
    description: "Une sieste à l'ombre d'un figuier : feuilles vertes, fruit laiteux et bois chauffé par le soleil.",
    notes_top: ['feuille de figuier', 'bergamote'], notes_heart: ['figue', 'galbanum'], notes_base: ['lait', 'cèdre', 'santal'] },
  { id: perfumeId(6), name: 'Patchouli Impérial', brand: 'Maison Saint-Clair', year_discontinued: null,
    description: "Reformulé en 2018 : la version d'origine, plus sombre et chocolatée, a disparu. Un patchouli terreux enrobé de cacao et d'ambre.",
    notes_top: ['bergamote', 'poivre rose'], notes_heart: ['patchouli', 'cacao'], notes_base: ['ambre', 'vanille', 'fève tonka'] },
  { id: perfumeId(7), name: 'Néroli des Îles', brand: 'Comptoir Azur', year_discontinued: 2015,
    description: "Un néroli marin et solaire, entre fleur d'oranger et embruns. L'été en flacon.",
    notes_top: ['néroli', 'bergamote', 'notes marines'], notes_heart: ["fleur d'oranger"], notes_base: ['musc blanc', 'ambrette'] },
  { id: perfumeId(8), name: 'Velours Vanille', brand: 'Maison Verlaine', year_discontinued: 2013,
    description: "Une vanille amandée et poudrée, gourmande sans être sucrée. Un classique réconfortant des années 2000.",
    notes_top: ['amande'], notes_heart: ['héliotrope', 'fleur d\'oranger'], notes_base: ['vanille', 'fève tonka', 'santal'] },
  { id: perfumeId(9), name: 'Encens Sacré', brand: 'Atelier Morvan', year_discontinued: 2021,
    description: "Une nef de pierre fraîche où flotte l'encens. Résineux, épuré, un brin mystique.",
    notes_top: ['poivre noir', 'cardamome'], notes_heart: ['encens', 'myrrhe'], notes_base: ['cèdre', 'labdanum', 'oud'] },
  { id: perfumeId(10), name: 'Rose Ancienne', brand: 'Parfums Delacroix', year_discontinued: 2008,
    description: "Une rose chyprée à l'ancienne, épicée de clou de girofle et posée sur la mousse de chêne. Élégante et un peu mélancolique.",
    notes_top: ['cassis', 'bergamote'], notes_heart: ['rose', 'géranium', 'clou de girofle'], notes_base: ['mousse de chêne', 'patchouli', 'musc'] },
  { id: perfumeId(11), name: 'Vétiver Gris', brand: 'Maison Saint-Clair', year_discontinued: 2017,
    description: "Un vétiver net et minéral, relevé de pamplemousse et de poivre. Le parfum de la chemise blanche.",
    notes_top: ['pamplemousse', 'poivre noir'], notes_heart: ['vétiver', 'gingembre'], notes_base: ['cèdre', 'musc'] },
  { id: perfumeId(12), name: 'Lait de Riz', brand: 'Maison Ondine', year_discontinued: 2019,
    description: "Une douceur lactée et cotonneuse, entre riz, poire et musc blanc. Comme une peau de bébé.",
    notes_top: ['poire'], notes_heart: ['riz', 'amande'], notes_base: ['lait', 'musc blanc', 'santal'] },
  { id: perfumeId(13), name: 'Chypre Mystère', brand: 'Comptoir Azur', year_discontinued: 2005,
    description: "Un grand chypre cuiré des années 80 : bergamote vive, jasmin opulent, mousse de chêne et cuir. Sophistiqué, très « soirée ».",
    notes_top: ['bergamote', 'pêche'], notes_heart: ['jasmin', 'rose'], notes_base: ['mousse de chêne', 'patchouli', 'cuir'] },
  { id: perfumeId(14), name: "Mimosa d'Hiver", brand: "Les Jardins d'Aliénor", year_discontinued: 2018,
    description: "Une brassée de mimosa poudré et amandé, un rayon de soleil en plein février.",
    notes_top: ['mandarine'], notes_heart: ['mimosa', 'violette'], notes_base: ['amande', 'héliotrope', 'musc'] },
];

export const SEED_PERFUMES: DiscontinuedPerfume[] = perfumes.map((p) => ({ ...p, image_url: null, status: 'approved', created_by: null }));

// ---------- Alternatives ----------
type Seed = [n: number, perfume: number, current: string, percent: number, explanation: string, advisor: string | null, status?: Alternative['status']];

const seeds: Seed[] = [
  [1, 1, 'braise', 88, "Même fond de cuir fumé et de bois brûlé, avec la vanille qui arrondit le tout. Un peu plus poivré en tête.", 'Camille, conseillère à Lyon'],
  [2, 1, 'bibliotheque', 76, "Plus doux et moins fumé : un cuir velours (daim) et du tabac blond. Idéal si vous aimiez surtout le côté réconfortant.", 'Nadia, conseillère à Bordeaux'],
  [3, 1, 'selle', 71, "Le cuir le plus fidèle des trois, mais plus sec et plus animal ; moins de vanille en fond.", 'Camille, conseillère à Lyon'],
  [4, 2, 'ambre-nu', 91, "Presque la même construction : bergamote en ouverture puis un ambre résineux et vanillé très enveloppant.", 'Sophie, conseillère à Paris'],
  [5, 2, 'nuit-doree', 82, "Même fond ambré et vanillé, avec une rose un peu plus présente au cœur.", 'Inès, conseillère à Nantes'],
  [6, 2, 'soie-ambree', 74, "Plus moderne et plus boisé (santal), légèrement épicé de cardamome en tête.", 'Sophie, conseillère à Paris'],
  [7, 3, 'iris-gris', 86, "Même iris poudré et violette, sur un fond musqué boisé. Un peu plus froid et poivré en ouverture.", 'Hélène, conseillère à Lille'],
  [8, 3, 'poudre-riz', 80, "Plus doux et plus gourmand : l'iris et l'héliotrope sont enrobés de riz et de vanille.", 'Nadia, conseillère à Bordeaux'],
  [9, 4, 'the-pluie', 89, "Le même trio bergamote, thé vert et jasmin, avec un musc blanc tout aussi propre.", 'Inès, conseillère à Nantes'],
  [10, 4, 'matin-clair', 78, "Un peu plus citronné et fleuri (muguet), mais la même sensation de fraîcheur apaisante.", 'Sophie, conseillère à Paris'],
  [11, 5, 'figuier', 87, "Même figuier vert et laiteux sur fond de cèdre. Très fidèle à l'esprit « sieste au soleil ».", 'Camille, conseillère à Lyon'],
  [12, 5, 'sieste', 72, "Plus vert et plus frais (galbanum), moins laiteux en fond.", 'Hélène, conseillère à Lyon'],
  [13, 6, 'patch-noir', 90, "Le patchouli chocolaté de la version d'origine : même accord cacao, ambre et vanille.", 'Nadia, conseillère à Bordeaux'],
  [14, 6, 'terre-cacao', 79, "Plus sec et moins ambré, mais on retrouve le duo patchouli et cacao.", 'Inès, conseillère à Nantes'],
  [15, 7, 'rivage', 88, "Même néroli marin et lumineux, avec un fond de musc blanc presque identique.", 'Sophie, conseillère à Paris'],
  [16, 7, 'orangeraie', 77, "Plus floral et moins iodé : la fleur d'oranger prend le dessus sur l'effet marin.", 'Camille, conseillère à Lyon'],
  [17, 8, 'creme-vanille', 85, "Même vanille amandée et poudrée grâce à l'héliotrope. Un tout petit peu plus sucrée.", 'Hélène, conseillère à Lille'],
  [18, 8, 'tonka-velours', 80, "Plus boisé (santal) et plus tonka, moins poudré, mais aussi réconfortant.", 'Nadia, conseillère à Bordeaux'],
  [19, 9, 'cathedrale', 89, "Le même encens frais et minéral, avec la myrrhe et un fond de cèdre.", 'Hélène, conseillère à Lille'],
  [20, 9, 'oud-encens', 70, "Plus riche et plus oriental : l'oud et le safran donnent du volume, la rose adoucit.", 'Inès, conseillère à Nantes'],
  [21, 10, 'rose-velours', 84, "Une rose chyprée au cassis sur mousse de chêne, très proche de l'esprit d'origine.", 'Sophie, conseillère à Paris'],
  [22, 10, 'jardin-anciennes', 78, "On retrouve la rose épicée au clou de girofle, mais sans l'effet mousse de chêne.", 'Camille, conseillère à Lyon'],
  [23, 11, 'vetiver-pluie', 90, "Même vétiver net, ouvert par le pamplemousse et le poivre noir.", 'Nadia, conseillère à Bordeaux'],
  [24, 11, 'gris-ardoise', 81, "Un vétiver plus musqué et gingembré, un peu plus doux en fond.", 'Hélène, conseillère à Lille'],
  [25, 12, 'nuage-lacte', 87, "La même douceur lactée de riz et de poire, sur un musc blanc cotonneux.", 'Inès, conseillère à Nantes'],
  [26, 13, 'chypre-moderne', 83, "Un chypre cuiré moderne : bergamote, jasmin, mousse de chêne et cuir, un peu moins opulent.", 'Sophie, conseillère à Paris'],
  [27, 13, 'feuille-or', 75, "Le côté pêche et jasmin du chypre d'origine, en plus lumineux, sans le cuir.", 'Camille, conseillère à Lyon'],
  // Mimosa d'Hiver n'a qu'une contribution en attente : la démo montre le relais de l'IA.
  [28, 14, 'soleil-hiver', 86, "Même mimosa amandé et poudré par l'héliotrope, avec une touche de mandarine.", 'Nadia, conseillère à Bordeaux', 'pending'],
  [29, 1, 'tabac-miel', 64, "Plutôt pour ceux qui aimaient le tabac : moins de cuir, plus de miel.", 'Inès, conseillère à Nantes', 'pending'],
  [30, 12, 'lin-frais', 40, "Musc blanc propre, mais sans le lacté.", 'Hélène, conseillère à Lille', 'rejected'],
];

export const SEED_ALTERNATIVES: Alternative[] = seeds.map(([n, p, key, percent, explanation, advisor, status]) => {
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
    source: 'advisor',
    status: status ?? 'approved',
    contributor_id: null,
    contributor_name: advisor,
    created_at: new Date(Date.UTC(2026, 8, 1 + n)).toISOString(),
  };
});
