// Référentiel des notes olfactives et petit lexique émotionnel.
// Sert à la recherche par notes, au moteur local (mode démo) et à normaliser les réponses de l'IA.

export type Family =
  | 'agrume'
  | 'aromatique'
  | 'vert'
  | 'floral'
  | 'poudré'
  | 'fruité'
  | 'épicé'
  | 'boisé'
  | 'ambré'
  | 'gourmand'
  | 'cuir'
  | 'musqué'
  | 'marin'
  | 'chypré';

export type Tier = 'top' | 'heart' | 'base';

export interface NoteDef {
  label: string;
  family: Family;
  tier: Tier;
}

export const NOTES: NoteDef[] = [
  // Têtes
  { label: 'bergamote', family: 'agrume', tier: 'top' },
  { label: 'citron', family: 'agrume', tier: 'top' },
  { label: 'mandarine', family: 'agrume', tier: 'top' },
  { label: 'pamplemousse', family: 'agrume', tier: 'top' },
  { label: 'orange amère', family: 'agrume', tier: 'top' },
  { label: 'néroli', family: 'agrume', tier: 'top' },
  { label: 'lavande', family: 'aromatique', tier: 'top' },
  { label: 'menthe', family: 'aromatique', tier: 'top' },
  { label: 'cardamome', family: 'épicé', tier: 'top' },
  { label: 'poivre rose', family: 'épicé', tier: 'top' },
  { label: 'poivre noir', family: 'épicé', tier: 'top' },
  { label: 'gingembre', family: 'épicé', tier: 'top' },
  { label: 'feuille de figuier', family: 'vert', tier: 'top' },
  { label: 'galbanum', family: 'vert', tier: 'top' },
  { label: 'thé vert', family: 'vert', tier: 'top' },
  { label: 'notes marines', family: 'marin', tier: 'top' },
  { label: 'poire', family: 'fruité', tier: 'top' },
  { label: 'cassis', family: 'fruité', tier: 'top' },
  { label: 'pêche', family: 'fruité', tier: 'top' },
  { label: 'prune', family: 'fruité', tier: 'top' },
  // Cœur
  { label: 'rose', family: 'floral', tier: 'heart' },
  { label: 'jasmin', family: 'floral', tier: 'heart' },
  { label: "fleur d'oranger", family: 'floral', tier: 'heart' },
  { label: 'tubéreuse', family: 'floral', tier: 'heart' },
  { label: 'muguet', family: 'floral', tier: 'heart' },
  { label: 'ylang-ylang', family: 'floral', tier: 'heart' },
  { label: 'mimosa', family: 'floral', tier: 'heart' },
  { label: 'géranium', family: 'floral', tier: 'heart' },
  { label: 'iris', family: 'poudré', tier: 'heart' },
  { label: 'violette', family: 'poudré', tier: 'heart' },
  { label: 'héliotrope', family: 'poudré', tier: 'heart' },
  { label: 'figue', family: 'fruité', tier: 'heart' },
  { label: 'cannelle', family: 'épicé', tier: 'heart' },
  { label: 'clou de girofle', family: 'épicé', tier: 'heart' },
  { label: 'safran', family: 'épicé', tier: 'heart' },
  { label: 'thé noir', family: 'aromatique', tier: 'heart' },
  { label: 'immortelle', family: 'ambré', tier: 'heart' },
  { label: 'riz', family: 'gourmand', tier: 'heart' },
  { label: 'amande', family: 'gourmand', tier: 'heart' },
  { label: 'miel', family: 'gourmand', tier: 'heart' },
  // Fond
  { label: 'vanille', family: 'gourmand', tier: 'base' },
  { label: 'fève tonka', family: 'gourmand', tier: 'base' },
  { label: 'cacao', family: 'gourmand', tier: 'base' },
  { label: 'caramel', family: 'gourmand', tier: 'base' },
  { label: 'ambre', family: 'ambré', tier: 'base' },
  { label: 'benjoin', family: 'ambré', tier: 'base' },
  { label: 'labdanum', family: 'ambré', tier: 'base' },
  { label: 'encens', family: 'ambré', tier: 'base' },
  { label: 'myrrhe', family: 'ambré', tier: 'base' },
  { label: 'oud', family: 'boisé', tier: 'base' },
  { label: 'santal', family: 'boisé', tier: 'base' },
  { label: 'cèdre', family: 'boisé', tier: 'base' },
  { label: 'vétiver', family: 'boisé', tier: 'base' },
  { label: 'patchouli', family: 'boisé', tier: 'base' },
  { label: 'bois de gaïac', family: 'boisé', tier: 'base' },
  { label: 'bouleau fumé', family: 'cuir', tier: 'base' },
  { label: 'cuir', family: 'cuir', tier: 'base' },
  { label: 'daim', family: 'cuir', tier: 'base' },
  { label: 'tabac', family: 'cuir', tier: 'base' },
  { label: 'mousse de chêne', family: 'chypré', tier: 'base' },
  { label: 'musc blanc', family: 'musqué', tier: 'base' },
  { label: 'musc', family: 'musqué', tier: 'base' },
  { label: 'ambrette', family: 'musqué', tier: 'base' },
  { label: 'lait', family: 'gourmand', tier: 'base' },
];

const BY_LABEL = new Map(NOTES.map((n) => [n.label, n]));

export const TIER_LABEL: Record<Tier, string> = { top: 'Notes de tête', heart: 'Notes de cœur', base: 'Notes de fond' };

export function notesForTier(tier: Tier) {
  return NOTES.filter((n) => n.tier === tier);
}

export function familyOf(label: string): Family | null {
  return BY_LABEL.get(normalizeNote(label))?.family ?? null;
}

export function normalizeNote(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Ramène un libellé libre (ex. réponse IA) vers une note connue quand c'est possible. */
export function canonicalNote(raw: string): string {
  const n = normalizeNote(raw);
  if (BY_LABEL.has(n)) return n;
  const plain = stripAccents(n);
  const exact = NOTES.find((d) => stripAccents(d.label) === plain);
  if (exact) return exact.label;
  // Sinon, la note connue la plus longue contenue dans le libellé (« vanille de Madagascar » donne « vanille »)
  const partial = NOTES.filter((d) => ` ${plain} `.includes(` ${stripAccents(d.label)} `)).sort((a, b) => b.label.length - a.label.length)[0];
  return partial?.label ?? n;
}

export function stripAccents(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Ressemblance entre une liste de notes recherchées et la pyramide d'un parfum (0 à 1).
 * Note identique = 1 ; même famille olfactive = 0,35.
 */
export function noteSimilarity(query: string[], perfumeNotes: string[]): number {
  if (!query.length || !perfumeNotes.length) return 0;
  const set = new Set(perfumeNotes.map(normalizeNote));
  const families = new Set(perfumeNotes.map(familyOf).filter(Boolean));
  let total = 0;
  for (const raw of query) {
    const q = normalizeNote(raw);
    if (set.has(q)) total += 1;
    else if (families.has(familyOf(q))) total += 0.35;
  }
  const recall = total / query.length;
  // Légère pénalité si le parfum est beaucoup plus chargé que la recherche
  const exact = query.filter((q) => set.has(normalizeNote(q))).length;
  const precision = exact / Math.max(set.size, 1);
  return Math.min(1, recall * 0.8 + precision * 0.2);
}

export function dominantFamily(notes: string[]): Family | null {
  const counts = new Map<Family, number>();
  notes.forEach((n, i) => {
    const f = familyOf(n);
    if (f) counts.set(f, (counts.get(f) ?? 0) + (notes.length - i));
  });
  let best: Family | null = null;
  let max = 0;
  counts.forEach((v, k) => {
    if (v > max) {
      max = v;
      best = k;
    }
  });
  return best;
}

// Lexique émotionnel : mots ou images d'un souvenir vers des notes.
// Utilisé par le moteur local (mode démo, ou secours si l'IA est indisponible).
export const EMOTION_LEXICON: { keys: string[]; notes: string[]; image: string }[] = [
  { keys: ['cheminee', 'feu', 'braise', 'fume', 'fumee', 'bois brule'], notes: ['bouleau fumé', 'bois de gaïac', 'encens'], image: 'un feu de bois' },
  { keys: ['cuir', 'fauteuil', 'selle', 'gant', 'veste en cuir', 'bibliotheque'], notes: ['cuir', 'daim', 'tabac'], image: 'le cuir patiné' },
  { keys: ['reconfort', 'cocon', 'doux', 'douceur', 'chaleur', 'chaud', 'enveloppant', 'calin', 'plaid', 'cachemire'], notes: ['vanille', 'fève tonka', 'ambre', 'musc'], image: 'une douceur enveloppante' },
  { keys: ['grand-mere', 'grand mere', 'mamie', 'rouge a levres', 'poudre', 'poudrier', 'maquillage', 'retro', 'vintage'], notes: ['iris', 'violette', 'héliotrope', 'rose'], image: 'un poudrier ancien' },
  { keys: ['propre', 'linge', 'savon', 'drap', 'coton', 'lessive', 'frais lave'], notes: ['musc blanc', 'ambrette', 'muguet'], image: 'le linge propre' },
  { keys: ['mer', 'plage', 'ocean', 'iode', 'vague', 'sel', 'embruns', 'ete'], notes: ['notes marines', 'néroli', 'bergamote'], image: "l'air marin" },
  { keys: ['soleil', 'vacances', 'sud', 'mediterranee', 'figuier', 'sieste'], notes: ['feuille de figuier', 'figue', 'bergamote', 'cèdre'], image: 'un jardin au soleil' },
  { keys: ['jardin', 'printemps', 'bouquet', 'fleur', 'fleuri', 'romantique'], notes: ['rose', 'jasmin', 'muguet', 'pêche'], image: 'un bouquet de printemps' },
  { keys: ['eglise', 'temple', 'spirituel', 'mystique', 'meditation', 'sacre'], notes: ['encens', 'myrrhe', 'labdanum'], image: "l'encens d'une église" },
  { keys: ['gateau', 'patisserie', 'gourmand', 'dessert', 'biscuit', 'caramel', 'sucre'], notes: ['vanille', 'caramel', 'amande', 'fève tonka'], image: 'une pâtisserie tiède' },
  { keys: ['chocolat', 'cacao'], notes: ['cacao', 'patchouli', 'vanille'], image: 'le cacao' },
  { keys: ['foret', 'sous-bois', 'mousse', 'pluie', 'terre', 'automne', 'humus'], notes: ['vétiver', 'patchouli', 'mousse de chêne', 'cèdre'], image: 'une forêt après la pluie' },
  { keys: ['the', 'tasse', 'salon de the', 'calme', 'zen', 'serein'], notes: ['thé vert', 'thé noir', 'bergamote', 'jasmin'], image: 'une tasse de thé' },
  { keys: ['epice', 'epices', 'marche', 'orient', 'noel', 'pain d epice', 'vin chaud'], notes: ['cannelle', 'clou de girofle', 'cardamome', 'ambre'], image: 'des épices chaudes' },
  { keys: ['elegant', 'chic', 'soiree', 'sophistique', 'classique', 'mysterieux'], notes: ['mousse de chêne', 'patchouli', 'jasmin', 'labdanum'], image: 'une élégance de soirée' },
  { keys: ['frais', 'fraicheur', 'energie', 'matin', 'pétillant', 'petillant', 'sport', 'dynamique'], notes: ['citron', 'pamplemousse', 'menthe', 'gingembre'], image: 'une fraîcheur matinale' },
  { keys: ['agrume', 'orange', 'citron', 'zeste'], notes: ['bergamote', 'mandarine', 'citron', 'orange amère'], image: 'des zestes d’agrumes' },
  { keys: ['sensuel', 'peau', 'intime', 'nuit', 'seduisant'], notes: ['musc', 'santal', 'ambre', 'tubéreuse'], image: 'la chaleur de la peau' },
  { keys: ['bois', 'boise', 'cabane', 'chalet', 'montagne', 'sapin'], notes: ['cèdre', 'santal', 'vétiver'], image: 'les bois' },
  { keys: ['miel', 'ruche', 'cire'], notes: ['miel', 'immortelle', 'benjoin'], image: 'le miel' },
  { keys: ['tabac', 'pipe', 'cigare', 'grand-pere', 'grand pere', 'papy'], notes: ['tabac', 'fève tonka', 'cuir', 'miel'], image: 'un tabac blond' },
  { keys: ['mimosa', 'hiver', 'fevrier', 'jaune'], notes: ['mimosa', 'amande', 'violette'], image: 'le mimosa en hiver' },
  { keys: ['riz', 'lait', 'lacte', 'bebe', 'enfance', 'tendresse'], notes: ['riz', 'lait', 'musc blanc', 'amande'], image: "une tendresse d'enfance" },
  { keys: ['oud', 'luxe', 'opulent', 'riche', 'intense', 'puissant'], notes: ['oud', 'safran', 'rose', 'ambre'], image: 'une opulence boisée' },
];

/** Traduction locale (sans IA) d'un souvenir en notes. */
export function interpretLocally(text: string): { notes: string[]; summary: string | null } {
  const plain = ` ${stripAccents(text).replace(/[^a-z0-9\s-]/g, ' ')} `;
  const scores = new Map<string, number>();
  const images: string[] = [];
  for (const entry of EMOTION_LEXICON) {
    const hit = entry.keys.some((k) => plain.includes(` ${k}`) || plain.includes(`${k} `));
    if (!hit) continue;
    images.push(entry.image);
    entry.notes.forEach((n, i) => scores.set(n, (scores.get(n) ?? 0) + (entry.notes.length - i)));
  }
  // Notes citées explicitement
  for (const def of NOTES) {
    if (plain.includes(` ${stripAccents(def.label)}`)) scores.set(def.label, (scores.get(def.label) ?? 0) + 5);
  }
  const notes = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([n]) => n);
  const summary = images.length
    ? `Votre souvenir évoque ${joinFr(images.slice(0, 3))}.`
    : null;
  return { notes, summary };
}

export function joinFr(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} et ${items[items.length - 1]}`;
}

// Familles proposées dans le questionnaire guidé, avec leurs notes représentatives.
export const GUIDED_FAMILIES: { id: string; label: string; hint: string; notes: string[]; family: Family }[] = [
  { id: 'boise', label: 'Boisé', hint: 'cèdre, santal, vétiver', notes: ['cèdre', 'santal', 'vétiver'], family: 'boisé' },
  { id: 'ambre', label: 'Ambré, oriental', hint: 'ambre, vanille, encens', notes: ['ambre', 'vanille', 'benjoin'], family: 'ambré' },
  { id: 'cuir', label: 'Cuir, fumé', hint: 'cuir, tabac, bois brûlé', notes: ['cuir', 'bouleau fumé', 'tabac'], family: 'cuir' },
  { id: 'floral', label: 'Floral', hint: 'rose, jasmin, muguet', notes: ['rose', 'jasmin', 'muguet'], family: 'floral' },
  { id: 'poudre', label: 'Poudré', hint: 'iris, violette, héliotrope', notes: ['iris', 'violette', 'héliotrope'], family: 'poudré' },
  { id: 'gourmand', label: 'Gourmand', hint: 'vanille, tonka, amande', notes: ['vanille', 'fève tonka', 'amande'], family: 'gourmand' },
  { id: 'frais', label: 'Frais, hespéridé', hint: 'bergamote, citron, néroli', notes: ['bergamote', 'citron', 'néroli'], family: 'agrume' },
  { id: 'epice', label: 'Épicé', hint: 'cannelle, poivre, cardamome', notes: ['cannelle', 'poivre noir', 'cardamome'], family: 'épicé' },
  { id: 'musque', label: 'Musqué, propre', hint: 'musc blanc, linge propre', notes: ['musc blanc', 'ambrette', 'musc'], family: 'musqué' },
  { id: 'vert', label: 'Vert, nature', hint: 'figuier, thé, galbanum', notes: ['feuille de figuier', 'thé vert', 'galbanum'], family: 'vert' },
];
