// Génère supabase/seed.sql à partir de src/data/seed.ts (source unique des données d'exemple).
// Usage : npm run seed:sql
import { writeFileSync } from 'node:fs';
import { SEED_ALTERNATIVES, SEED_PERFUMES } from '../src/data/seed.ts';

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return `array[${v.map(q).join(', ')}]::text[]`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

const lines: string[] = [
  '-- Données de test FICTIVES (Accord Perdu) (généré par scripts/generate-seed-sql.ts, ne pas modifier à la main)',
  'begin;',
  '',
  'insert into public.discontinued_perfumes (id, name, brand, year_discontinued, description, notes_top, notes_heart, notes_base, image_url, status) values',
  SEED_PERFUMES.map((p) =>
    `  (${[p.id, p.name, p.brand, p.year_discontinued, p.description, p.notes_top, p.notes_heart, p.notes_base, p.image_url].map(q).join(', ')}, '${p.status}')`,
  ).join(',\n') + '\non conflict (id) do nothing;',
  '',
  'insert into public.alternatives (id, discontinued_perfume_id, name, brand, similarity_percent, explanation, common_notes, brand_url, image_url, price_min, price_max, where_to_buy, endorsement_count, source, status, contributor_name, created_at) values',
  SEED_ALTERNATIVES.map((a) =>
    `  (${[a.id, a.discontinued_perfume_id, a.name, a.brand, a.similarity_percent, a.explanation, a.common_notes, a.brand_url, a.image_url, a.price_min, a.price_max, a.where_to_buy, a.endorsement_count].map(q).join(', ')}, '${a.source}', '${a.status}', ${q(a.contributor_name)}, ${q(a.created_at)})`,
  ).join(',\n') + '\non conflict (id) do nothing;',
  '',
  'commit;',
  '',
];

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), lines.join('\n'));
console.log(`seed.sql : ${SEED_PERFUMES.length} parfums disparus, ${SEED_ALTERNATIVES.length} alternatives.`);
