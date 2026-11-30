// Edge function Supabase "ai-match" : deux tâches IA pour Accord Perdu.
//  - interpret : traduire un souvenir / une émotion en notes olfactives structurées ;
//  - suggest   : proposer des parfums ACTUELS proches quand la base des conseillères ne suffit pas.
// Les suggestions sont enregistrées (source 'ai', statut 'pending') pour relecture par l'admin
// et pour pouvoir recevoir des retours "utile / pas pertinent".
//
// Secrets requis : ANTHROPIC_API_KEY (supabase secrets set ANTHROPIC_API_KEY=...)
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement par Supabase.

import Anthropic from 'npm:@anthropic-ai/sdk';
import { zodOutputFormat } from 'npm:@anthropic-ai/sdk/helpers/zod';
import { z } from 'npm:zod';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-opus-5-5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const anthropic = new Anthropic(); // lit ANTHROPIC_API_KEY
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const SYSTEM_PROMPT = `Tu es l'assistant olfactif d'Accord Perdu, un service français qui aide le grand public à retrouver une alternative actuelle à un parfum arrêté ou reformulé.

Règles impératives :
- Ne propose QUE des parfums actuellement commercialisés. Si tu n'es pas sûr qu'un parfum soit encore en vente, ne le propose pas, ou mets "uncertain" à true et dis-le dans l'explication.
- Dis clairement quand tu es incertain (sur la composition, la ressemblance ou la disponibilité). Ne surestime jamais le pourcentage de ressemblance : au-delà de 85 %, il faut être très confiant.
- Tu es une IA : ne prétends jamais être une conseillère, ni que tes suggestions ont été vérifiées par une personne.
- Les prix et les enseignes sont indicatifs : donne une fourchette prudente pour la France, ou null si tu ne sais pas.
- N'invente pas d'URL : "brand_url" est la page d'accueil officielle de la marque si tu la connais avec certitude, sinon null.
- Écris en français simple, chaleureux et concret, sans jargon. Les explications font une ou deux phrases courtes, du type « Même fond ambré et boisé, un peu plus frais en tête. »
- Les notes olfactives sont en français, en minuscules, avec leur nom usuel (ex. « bergamote », « fève tonka », « bouleau fumé », « musc blanc »).`;

const InterpretSchema = z.object({
  notes: z.array(z.string()).describe('3 à 8 notes olfactives, de la plus importante à la moins importante'),
  summary: z.string().describe("Une phrase qui reformule l'image olfactive, commençant par « Votre souvenir évoque »"),
});

const SuggestSchema = z.object({
  suggestions: z.array(
    z.object({
      name: z.string(),
      brand: z.string(),
      similarity_percent: z.number().describe('Ressemblance estimée, entier de 0 à 100'),
      explanation: z.string(),
      common_notes: z.array(z.string()),
      brand_url: z.string().nullable(),
      price_min: z.number().nullable().describe('Prix indicatif minimum en euros (plus petit flacon courant), null si inconnu'),
      price_max: z.number().nullable().describe('Prix indicatif maximum en euros (plus grand flacon courant), null si inconnu'),
      where_to_buy: z.array(z.string()).describe('Enseignes françaises où il est habituellement vendu (ex. Sephora, Nocibé, Marionnaud, Galeries Lafayette, site de la marque)'),
      uncertain: z.boolean(),
    }),
  ),
});

type Body = {
  task?: 'interpret' | 'suggest';
  text?: string;
  perfume_id?: string | null;
  free_name?: string | null;
  notes?: string[];
  context?: 'self' | 'gift' | null;
  exclude?: { name: string; brand: string }[];
  count?: number;
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().slice(0, max) : '');

async function interpret(text: string) {
  const response = await anthropic.messages.parse({
    model: MODEL,
    max_tokens: 2000,
    output_config: { effort: 'low', format: zodOutputFormat(InterpretSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `Traduis cette description libre d'un parfum (émotion, image ou souvenir) en notes olfactives.\n\n<description>\n${text}\n</description>`,
      },
    ],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) throw new Error('Interprétation impossible');
  const out = response.parsed_output;
  return {
    notes: [...new Set(out.notes.map((n) => n.trim().toLowerCase()).filter(Boolean))].slice(0, 8),
    summary: out.summary.trim() || null,
  };
}

async function suggest(body: Body) {
  const count = Math.min(Math.max(Number(body.count) || 3, 1), 5);
  const exclude = (body.exclude ?? []).slice(0, 10).map((e) => `${clean(e.name, 120)} (${clean(e.brand, 120)})`);
  const notes = (body.notes ?? []).slice(0, 20).map((n) => clean(n, 40)).filter(Boolean);

  let perfume: Record<string, unknown> | null = null;
  if (body.perfume_id) {
    const { data } = await admin
      .from('discontinued_perfumes')
      .select('id, name, brand, year_discontinued, description, notes_top, notes_heart, notes_base')
      .eq('id', body.perfume_id)
      .eq('status', 'approved')
      .maybeSingle();
    perfume = data;
  }

  const target = perfume
    ? `Parfum disparu : « ${perfume.name} » de ${perfume.brand}${perfume.year_discontinued ? `, arrêté en ${perfume.year_discontinued}` : ''}.
Description : ${perfume.description}
Notes de tête : ${(perfume.notes_top as string[]).join(', ')}
Notes de cœur : ${(perfume.notes_heart as string[]).join(', ')}
Notes de fond : ${(perfume.notes_base as string[]).join(', ')}`
    : body.free_name
      ? `Parfum disparu indiqué par la personne (absent de notre base, à identifier si tu le connais) : « ${clean(body.free_name, 120)} ».`
      : `La personne recherche un parfum avec ces notes : ${notes.join(', ')}.`;

  const response = await anthropic.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: 'low', format: zodOutputFormat(SuggestSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: `${target}
${body.context === 'gift' ? "C'est pour offrir.\n" : ''}${exclude.length ? `Ne propose pas ces parfums, déjà recommandés : ${exclude.join(' ; ')}.\n` : ''}
Propose jusqu'à ${count} parfums actuellement commercialisés qui s'en rapprochent le plus, du plus proche au moins proche.
Si tu ne reconnais pas le parfum ou si tu n'as pas assez d'informations, renvoie une liste vide plutôt que d'inventer.`,
      },
    ],
  });
  if (response.stop_reason === 'refusal' || !response.parsed_output) return [];

  const rows = response.parsed_output.suggestions.slice(0, count).map((s) => ({
    discontinued_perfume_id: perfume ? (perfume.id as string) : null,
    name: clean(s.name, 120),
    brand: clean(s.brand, 120),
    similarity_percent: Math.round(Math.min(95, Math.max(0, s.similarity_percent))),
    explanation: clean(s.explanation, 600),
    common_notes: s.common_notes.map((n) => clean(n, 40).toLowerCase()).filter(Boolean).slice(0, 8),
    brand_url: s.brand_url && /^https:\/\/[^\s]+$/i.test(s.brand_url) ? s.brand_url : null,
    price_min: s.price_min && s.price_min > 0 ? Math.round(s.price_min) : null,
    price_max: s.price_max && s.price_max > 0 ? Math.round(Math.max(s.price_max, s.price_min ?? 0)) : null,
    where_to_buy: s.where_to_buy.map((w) => clean(w, 60)).filter(Boolean).slice(0, 6),
    uncertain: s.uncertain || s.similarity_percent < 60,
    source: 'ai' as const,
    status: 'pending' as const,
  })).filter((r) => r.name && r.brand);

  // Enregistrement (sans doublon) pour la modération et les retours utilisateurs.
  const saved = [];
  for (const row of rows) {
    let q = admin.from('alternatives').select('*').eq('source', 'ai').eq('name', row.name).eq('brand', row.brand);
    q = row.discontinued_perfume_id ? q.eq('discontinued_perfume_id', row.discontinued_perfume_id) : q.is('discontinued_perfume_id', null);
    const { data: existing } = await q.limit(1).maybeSingle();
    if (existing) {
      saved.push({ ...existing, explanation: row.explanation, similarity_percent: row.similarity_percent, uncertain: row.uncertain });
      continue;
    }
    const { data, error } = await admin.from('alternatives').insert(row).select('*').single();
    saved.push(error ? { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() } : data);
  }
  return saved;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Corps JSON invalide' }, 400);
  }

  try {
    if (body.task === 'interpret') {
      const text = clean(body.text, 500);
      if (text.length < 3) return json({ error: 'Description trop courte' }, 400);
      return json(await interpret(text));
    }
    if (body.task === 'suggest') {
      return json({ suggestions: await suggest(body) });
    }
    return json({ error: 'Tâche inconnue' }, 400);
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'IA surchargée, réessayez' }, 429);
    if (err instanceof Anthropic.APIError) {
      console.error('Erreur API Claude', err.status, err.message);
      return json({ error: 'IA indisponible' }, 502);
    }
    console.error(err);
    return json({ error: 'Erreur interne' }, 500);
  }
});
