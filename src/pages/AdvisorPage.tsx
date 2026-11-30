import { BadgeCheck, CheckCircle2, Clock, FilePen, ListChecks, Pencil, PlusCircle } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Badges';
import TagInput from '../components/TagInput';
import { useAuth } from '../context/AuthContext';
import { RETAILERS } from '../data/seed';
import { backend } from '../lib/backend';
import { stripAccents } from '../lib/notes';
import { allNotes } from '../lib/search';
import type { Alternative, ContributionRow, DiscontinuedPerfume, NewDiscontinuedInput, PerfumeEditRow } from '../lib/types';

type Tab = 'propose' | 'confirm' | 'fiches' | 'mine';

export default function AdvisorPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('propose');
  const [rows, setRows] = useState<ContributionRow[] | null>(null);
  const [edits, setEdits] = useState<PerfumeEditRow[]>([]);
  const approved = profile?.role === 'advisor' || profile?.role === 'admin';

  const loadMine = () => {
    backend.myContributions().then(setRows).catch(() => setRows([]));
    backend.myPerfumeEdits().then(setEdits).catch(() => setEdits([]));
  };
  useEffect(() => {
    if (approved) loadMine();
  }, [approved]);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0 };
    rows?.forEach((r) => c[r.alternative.status]++);
    return c;
  }, [rows]);

  if (!profile) return null;

  if (!approved) {
    return (
      <div className="container-s max-w-2xl py-16 text-center">
        <Clock className="mx-auto h-10 w-10 text-cuivre-500" />
        <p className="eyebrow mt-4">Espace conseillère</p>
        <h1 className="mt-2 text-4xl font-medium">
          {profile.advisor_status === 'pending' ? 'Votre candidature est en cours d’examen' : profile.advisor_status === 'rejected' ? 'Candidature non retenue' : 'Cet espace est réservé aux conseillères'}
        </h1>
        <p className="mt-4 text-mauve-500">
          {profile.advisor_status === 'pending'
            ? "Merci ! L'équipe vérifie chaque profil pour garantir des recommandations fiables. Vous pourrez contribuer dès la validation."
            : profile.advisor_status === 'rejected'
              ? 'Écrivez-nous à contact@accordperdu.example pour en savoir plus.'
              : 'Vous pouvez proposer votre candidature depuis votre compte.'}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/recherche" className="btn-secondary">Faire une recherche</Link>
          <Link to="/compte" className="btn-primary">Mon compte</Link>
        </div>
      </div>
    );
  }

  const TABS = [
    ['propose', 'Proposer', PlusCircle],
    ['confirm', 'Confirmer', BadgeCheck],
    ['fiches', 'Fiches', FilePen],
    ['mine', 'Mes contributions', ListChecks],
  ] as const;

  return (
    <div className="container-s max-w-4xl pb-10 pt-8 md:pt-14">
      <p className="eyebrow">Espace conseillère</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Bonjour{profile.display_name ? `, ${profile.display_name.split(',')[0]}` : ''}</h1>
      <p className="mt-3 text-mauve-500">Merci de partager votre expertise. Chaque proposition est relue avant d'apparaître dans les résultats.</p>

      <div className="mt-8 grid grid-cols-3 gap-3">
        {([['En attente', counts.pending], ['Validées', counts.approved], ['Refusées', counts.rejected]] as const).map(([l, v]) => (
          <div key={l} className="card px-3 py-4 text-center">
            <p className="font-serif text-3xl font-semibold text-mauve-800">{rows ? v : '·'}</p>
            <p className="text-xs text-mauve-500 sm:text-sm">{l}</p>
          </div>
        ))}
      </div>

      <div role="tablist" className="mt-8 flex gap-1 overflow-x-auto border-b border-amande-200">
        {TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition sm:px-4 ${tab === id ? 'border-cuivre-500 text-mauve-800' : 'border-transparent text-mauve-500 hover:text-mauve-800'}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'propose' && <ContributionForm onDone={loadMine} onSeeMine={() => setTab('mine')} />}
      {tab === 'confirm' && <ConfirmList />}
      {tab === 'fiches' && <PerfumeEditor edits={edits} onDone={loadMine} />}
      {tab === 'mine' && <MyContributions rows={rows} onChanged={loadMine} />}
    </div>
  );
}

/** Cases à cocher : la conseillère confirme les alternatives proposées par ses collègues. */
function ConfirmList() {
  const { profile } = useAuth();
  const [perfumes, setPerfumes] = useState<DiscontinuedPerfume[]>([]);
  const [alts, setAlts] = useState<Alternative[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());

  useEffect(() => {
    backend.listPerfumes().then(setPerfumes);
    backend.listApprovedAlternatives().then((a) => setAlts(a.filter((x) => x.source === 'advisor')));
    backend.myEndorsements().then((ids) => setMine(new Set(ids)));
  }, []);

  async function toggle(a: Alternative) {
    const on = !mine.has(a.id);
    await backend.endorseAlternative(a.id, on);
    setMine((m) => {
      const n = new Set(m);
      if (on) n.add(a.id);
      else n.delete(a.id);
      return n;
    });
  }

  return (
    <div className="mt-6 space-y-6">
      <p className="text-mauve-500">Cochez les alternatives que vous recommanderiez vous aussi. Le nombre de confirmations rassure les clientes.</p>
      {perfumes.map((p) => {
        const list = alts.filter((a) => a.discontinued_perfume_id === p.id && a.contributor_id !== profile?.id);
        if (!list.length) return null;
        return (
          <section key={p.id} className="card p-5">
            <h2 className="text-xl font-medium">{p.name} <span className="font-sans text-sm font-normal text-mauve-400">· {p.brand}</span></h2>
            <ul className="mt-3 divide-y divide-amande-100">
              {list.map((a) => (
                <li key={a.id}>
                  <label className="flex cursor-pointer items-center gap-3 py-3">
                    <input type="checkbox" checked={mine.has(a.id)} onChange={() => toggle(a)} className="h-5 w-5 shrink-0 accent-mousse-500" />
                    <span className="min-w-0 flex-1">
                      <span className="font-medium text-mauve-800">{a.name}</span> <span className="text-mauve-500">· {a.brand}</span>
                      <span className="block truncate text-sm text-mauve-400">{a.similarity_percent} % · {a.explanation}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function MyContributions({ rows, onChanged }: { rows: ContributionRow[] | null; onChanged: () => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!rows) return <p className="py-10 text-center text-mauve-400">Chargement…</p>;
  if (!rows.length) return <p className="py-10 text-center text-mauve-500">Vous n'avez encore proposé aucune alternative.</p>;
  return (
    <ul className="mt-6 space-y-3">
      {rows.map(({ alternative: a, perfume }) => (
        <li key={a.id} className="card p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-mauve-400">
                Pour {perfume ? <Link className="underline-offset-4 hover:underline" to={`/parfum/${perfume.id}`}>{perfume.name}</Link> : 'parfum inconnu'}
                {perfume?.status === 'pending' && ' (nouvelle fiche)'}
              </p>
              <p className="mt-0.5 font-serif text-xl font-medium text-mauve-800">{a.name} <span className="font-sans text-base font-normal text-mauve-500">· {a.brand}</span></p>
              <p className="mt-1 line-clamp-2 text-sm text-mauve-500">{a.explanation}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="font-serif text-xl font-semibold text-mauve-700">{a.similarity_percent}%</span>
              <StatusBadge status={a.status} />
              <button onClick={() => setEditing(editing === a.id ? null : a.id)} className="rounded-full p-2 text-mauve-400 hover:bg-amande-100" aria-label="Modifier">
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          </div>
          {editing === a.id && (
            <AlternativeFields
              initial={a}
              submitLabel="Enregistrer (repasse en relecture)"
              suggestions={perfume ? allNotes(perfume) : []}
              onSubmit={async (v) => {
                await backend.updateMyAlternative(a.id, v);
                setEditing(null);
                onChanged();
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

const sentenceCount = (s: string) => s.split(/[.!?…]+/).filter((x) => x.trim().length > 2).length;

type AltValues = Pick<Alternative, 'brand' | 'name' | 'brand_url' | 'similarity_percent' | 'explanation' | 'common_notes' | 'price_min' | 'price_max' | 'where_to_buy'>;

function AlternativeFields({ initial, suggestions, onSubmit, submitLabel, children }: {
  initial?: Partial<AltValues>;
  suggestions: string[];
  onSubmit: (v: AltValues & { brand_url: string }) => Promise<void>;
  submitLabel: string;
  children?: ReactNode;
}) {
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [url, setUrl] = useState(initial?.brand_url ?? '');
  const [percent, setPercent] = useState(initial?.similarity_percent ?? 80);
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [common, setCommon] = useState<string[]>(initial?.common_notes ?? []);
  const [pmin, setPmin] = useState(initial?.price_min?.toString() ?? '');
  const [pmax, setPmax] = useState(initial?.price_max?.toString() ?? '');
  const [where, setWhere] = useState<string[]>(initial?.where_to_buy ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (sentenceCount(explanation) > 3) return setError("L'explication doit tenir en 1 à 3 phrases.");
    let u = url.trim();
    if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
    try {
      new URL(u);
    } catch {
      return setError("Le lien vers la marque n'est pas valide.");
    }
    const min = pmin ? Number(pmin) : null;
    const max = pmax ? Number(pmax) : null;
    if (min !== null && max !== null && max < min) return setError('Le prix maximum doit être supérieur au prix minimum.');
    setBusy(true);
    try {
      await onSubmit({ brand: brand.trim(), name: name.trim(), brand_url: u, similarity_percent: percent, explanation: explanation.trim(), common_notes: common, price_min: min, price_max: max, where_to_buy: where });
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'envoi a échoué.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-5">
      {children}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="alt-brand">Marque</label>
          <input id="alt-brand" className="input" required value={brand} onChange={(e) => setBrand(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="alt-name">Nom du parfum</label>
          <input id="alt-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="alt-url">Lien vers la page de la marque</label>
        <input id="alt-url" className="input" inputMode="url" required placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="alt-pct">Ressemblance estimée</label>
          <span className="font-serif text-3xl font-semibold text-mauve-800">{percent}%</span>
        </div>
        <input id="alt-pct" type="range" min={0} max={100} value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="w-full accent-mousse-500" />
        <div className="mt-1 flex justify-between text-xs text-mauve-400"><span>Lointain</span><span>Même famille</span><span>Quasi identique</span></div>
      </div>
      <div>
        <label className="label" htmlFor="alt-expl">En quoi est-il proche ? <span className="font-normal text-mauve-400">(1 à 3 phrases)</span></label>
        <textarea id="alt-expl" className="input resize-none" rows={3} required minLength={15} maxLength={400} placeholder="Ex. Même fond ambré et boisé, un peu plus frais en tête." value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        <p className={`mt-1 text-xs ${sentenceCount(explanation) > 3 ? 'text-cuivre-700' : 'text-mauve-400'}`}>{sentenceCount(explanation)} phrase(s) · {explanation.length}/400</p>
      </div>
      <div>
        <label className="label" htmlFor="alt-notes">Notes communes</label>
        <TagInput id="alt-notes" value={common} onChange={setCommon} suggestions={suggestions} />
      </div>
      <fieldset>
        <legend className="label">Fourchette de prix (€)</legend>
        <div className="flex items-center gap-2">
          <input aria-label="Prix minimum" className="input w-28" type="number" min={0} inputMode="decimal" placeholder="min" value={pmin} onChange={(e) => setPmin(e.target.value)} />
          <span className="text-mauve-400">à</span>
          <input aria-label="Prix maximum" className="input w-28" type="number" min={0} inputMode="decimal" placeholder="max" value={pmax} onChange={(e) => setPmax(e.target.value)} />
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Où le trouver</legend>
        <div className="flex flex-wrap gap-1.5">
          {RETAILERS.map((r) => {
            const on = where.includes(r);
            return (
              <label key={r} className={`chip cursor-pointer py-1 ${on ? 'chip-on' : 'chip-off'}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setWhere(on ? where.filter((x) => x !== r) : [...where, r])} />
                {r}
              </label>
            );
          })}
        </div>
      </fieldset>
      {error && <p className="rounded-2xl bg-cuivre-100 px-4 py-3 text-sm text-cuivre-700" role="alert">{error}</p>}
      <button className="btn-primary w-full py-3.5" disabled={busy}>{busy ? 'Envoi…' : submitLabel}</button>
    </form>
  );
}

function usePerfumes() {
  const [perfumes, setPerfumes] = useState<DiscontinuedPerfume[]>([]);
  const reload = () => backend.listPerfumesForContribution().then(setPerfumes).catch(() => setPerfumes([]));
  useEffect(() => {
    reload();
  }, []);
  return { perfumes, reload };
}

function PerfumePicker({ perfumes, onPick }: { perfumes: DiscontinuedPerfume[]; onPick: (p: DiscontinuedPerfume) => void }) {
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const s = stripAccents(q.trim());
    return perfumes.filter((p) => !s || stripAccents(`${p.name} ${p.brand}`).includes(s)).slice(0, 8);
  }, [perfumes, q]);
  return (
    <div>
      <label className="label" htmlFor="perfume-pick">Rechercher dans la base</label>
      <input id="perfume-pick" className="input" placeholder="Nom ou marque…" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-2 max-h-64 divide-y divide-amande-100 overflow-auto rounded-2xl border border-amande-200 bg-white">
        {matches.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onPick(p)} className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left hover:bg-lin-200">
              <span><span className="font-medium text-mauve-800">{p.name}</span><span className="text-mauve-500">, {p.brand}</span></span>
              {p.status === 'pending' && <span className="text-xs text-cuivre-600">en attente</span>}
            </button>
          </li>
        ))}
        {!matches.length && <li className="px-4 py-3 text-sm text-mauve-500">Aucun parfum trouvé.</li>}
      </ul>
    </div>
  );
}

function PerfumeFields({ value, onChange }: { value: NewDiscontinuedInput; onChange: (v: NewDiscontinuedInput) => void }) {
  const set = <K extends keyof NewDiscontinuedInput>(k: K, v: NewDiscontinuedInput[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="np-name">Nom</label><input id="np-name" className="input" required value={value.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label className="label" htmlFor="np-brand">Marque</label><input id="np-brand" className="input" required value={value.brand} onChange={(e) => set('brand', e.target.value)} /></div>
      </div>
      <div className="sm:w-1/2">
        <label className="label" htmlFor="np-year">Année d'arrêt <span className="font-normal text-mauve-400">(vide si reformulé ou inconnu)</span></label>
        <input id="np-year" className="input" inputMode="numeric" value={value.year_discontinued ?? ''} onChange={(e) => set('year_discontinued', /^\d{4}$/.test(e.target.value) ? Number(e.target.value) : null)} placeholder="Ex. 2015" />
      </div>
      <div>
        <label className="label" htmlFor="np-desc">Description</label>
        <textarea id="np-desc" className="input resize-none" rows={3} required value={value.description} onChange={(e) => set('description', e.target.value)} placeholder="Comment le décririez-vous à une cliente ?" />
      </div>
      <div><label className="label" htmlFor="np-top">Notes de tête</label><TagInput id="np-top" value={value.notes_top} onChange={(v) => set('notes_top', v)} /></div>
      <div><label className="label" htmlFor="np-heart">Notes de cœur</label><TagInput id="np-heart" value={value.notes_heart} onChange={(v) => set('notes_heart', v)} /></div>
      <div><label className="label" htmlFor="np-base">Notes de fond</label><TagInput id="np-base" value={value.notes_base} onChange={(v) => set('notes_base', v)} /></div>
    </div>
  );
}

const emptyPerfume = (): NewDiscontinuedInput => ({ name: '', brand: '', year_discontinued: null, description: '', notes_top: [], notes_heart: [], notes_base: [] });

function ContributionForm({ onDone, onSeeMine }: { onDone: () => void; onSeeMine: () => void }) {
  const { profile } = useAuth();
  const { perfumes, reload } = usePerfumes();
  const [selected, setSelected] = useState<DiscontinuedPerfume | null>(null);
  const [creating, setCreating] = useState(false);
  const [np, setNp] = useState(emptyPerfume);
  const [success, setSuccess] = useState(false);

  if (success) {
    return (
      <div className="card mt-6 animate-apparition p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-mousse-500" />
        <h2 className="mt-4 text-3xl font-medium">Merci pour votre contribution !</h2>
        <p className="mt-2 text-mauve-500">Elle est en attente de validation.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="btn-ghost" onClick={onSeeMine}>Voir mes contributions</button>
          <button className="btn-primary" onClick={() => setSuccess(false)}>Proposer une autre alternative</button>
        </div>
      </div>
    );
  }

  const suggestions = selected ? allNotes(selected) : [...np.notes_top, ...np.notes_heart, ...np.notes_base];

  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-medium"><span className="text-cuivre-500">1.</span> Le parfum disparu</h2>
        <div className="mt-4">
          {selected ? (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-lin-200 px-4 py-3">
              <div>
                <p className="font-medium text-mauve-800">{selected.name}</p>
                <p className="text-sm text-mauve-500">{selected.brand}{selected.status === 'pending' ? ' · fiche en attente' : ''}</p>
              </div>
              <button type="button" className="text-sm text-cuivre-600 underline-offset-4 hover:underline" onClick={() => setSelected(null)}>Changer</button>
            </div>
          ) : creating ? (
            <>
              <PerfumeFields value={np} onChange={setNp} />
              <button type="button" className="mt-3 text-sm text-mauve-500 underline-offset-4 hover:underline" onClick={() => setCreating(false)}>Annuler, choisir dans la liste</button>
            </>
          ) : (
            <>
              <PerfumePicker perfumes={perfumes} onPick={setSelected} />
              <button type="button" onClick={() => setCreating(true)} className="btn-ghost btn-sm mt-4">
                <PlusCircle className="h-4 w-4" /> Il n'est pas dans la liste : créer sa fiche
              </button>
            </>
          )}
        </div>
      </section>

      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-medium"><span className="text-cuivre-500">2.</span> L'alternative actuelle que vous recommandez</h2>
        <AlternativeFields
          suggestions={suggestions}
          submitLabel="Envoyer ma proposition"
          onSubmit={async (v) => {
            if (!selected && !creating) throw new Error('Choisissez le parfum disparu, ou créez sa fiche.');
            if (creating && (!np.name.trim() || !np.brand.trim() || !np.description.trim())) throw new Error('Complétez le nom, la marque et la description du parfum disparu.');
            const perfume = selected ?? (await backend.createPerfume({ ...np, name: np.name.trim(), brand: np.brand.trim(), description: np.description.trim() }));
            await backend.createAlternative({ ...v, discontinued_perfume_id: perfume.id }, profile?.display_name ?? null);
            setSelected(null);
            setCreating(false);
            setNp(emptyPerfume());
            reload();
            onDone();
            setSuccess(true);
          }}
        />
      </section>
    </div>
  );
}

/** Ajout et modification de fiches : les modifications de fiches publiées passent par la validation admin. */
function PerfumeEditor({ edits, onDone }: { edits: PerfumeEditRow[]; onDone: () => void }) {
  const { profile } = useAuth();
  const { perfumes, reload } = usePerfumes();
  const [selected, setSelected] = useState<DiscontinuedPerfume | null>(null);
  const [draft, setDraft] = useState<NewDiscontinuedInput>(emptyPerfume);
  const [done, setDone] = useState<string | null>(null);

  function pick(p: DiscontinuedPerfume) {
    setSelected(p);
    setDraft({ name: p.name, brand: p.brand, year_discontinued: p.year_discontinued, description: p.description, notes_top: p.notes_top, notes_heart: p.notes_heart, notes_base: p.notes_base });
    setDone(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    const changes: Partial<NewDiscontinuedInput> = {};
    (Object.keys(draft) as (keyof NewDiscontinuedInput)[]).forEach((k) => {
      if (JSON.stringify(draft[k]) !== JSON.stringify(selected[k])) (changes as Record<string, unknown>)[k] = draft[k];
    });
    if (!Object.keys(changes).length) return setDone('Aucune modification à envoyer.');
    await backend.proposePerfumeEdit(selected.id, changes, profile?.display_name ?? null);
    setDone(selected.status === 'approved' ? 'Proposition envoyée : elle sera appliquée après validation.' : 'Fiche mise à jour.');
    setSelected(null);
    reload();
    onDone();
  }

  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-medium">Modifier une fiche</h2>
        <p className="mt-1 text-sm text-mauve-500">Corrigez une année, une description ou la pyramide olfactive. Pour créer une fiche, passez par l'onglet « Proposer ».</p>
        {done && <p className="mt-4 rounded-2xl bg-mousse-100 px-4 py-3 text-sm text-mousse-700">{done}</p>}
        <div className="mt-4">
          {selected ? (
            <form onSubmit={submit}>
              <PerfumeFields value={draft} onChange={setDraft} />
              <div className="mt-5 flex gap-2">
                <button className="btn-primary">Envoyer la modification</button>
                <button type="button" className="btn-ghost" onClick={() => setSelected(null)}>Annuler</button>
              </div>
            </form>
          ) : (
            <PerfumePicker perfumes={perfumes} onPick={pick} />
          )}
        </div>
      </section>

      {edits.length > 0 && (
        <section>
          <h3 className="text-xl font-medium">Mes propositions de modification</h3>
          <ul className="mt-3 space-y-2">
            {edits.map(({ edit, perfume }) => (
              <li key={edit.id} className="card flex items-center justify-between gap-3 px-5 py-3">
                <span className="min-w-0 text-sm">
                  <span className="font-medium text-mauve-800">{perfume?.name ?? 'Fiche'}</span>
                  <span className="text-mauve-500"> · {Object.keys(edit.changes).length} champ(s) modifié(s)</span>
                </span>
                <StatusBadge status={edit.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

