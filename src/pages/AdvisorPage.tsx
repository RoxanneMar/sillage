import { CheckCircle2, ListChecks, PlusCircle } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Badges';
import TagInput from '../components/TagInput';
import { useAuth } from '../context/AuthContext';
import { backend } from '../lib/backend';
import { stripAccents } from '../lib/notes';
import { allNotes } from '../lib/search';
import type { ContributionRow, DiscontinuedPerfume } from '../lib/types';

type Tab = 'propose' | 'mine';

export default function AdvisorPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('propose');
  const [rows, setRows] = useState<ContributionRow[] | null>(null);

  const loadMine = () => backend.myContributions().then(setRows).catch(() => setRows([]));
  useEffect(() => {
    loadMine();
  }, []);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, rejected: 0 };
    rows?.forEach((r) => c[r.alternative.status]++);
    return c;
  }, [rows]);

  return (
    <div className="container-s max-w-4xl pb-10 pt-10 md:pt-14">
      <p className="eyebrow">Espace conseillère</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Bonjour{profile?.display_name ? `, ${profile.display_name.split(',')[0]}` : ''}</h1>
      <p className="mt-3 text-brun-500">Merci de partager votre expertise. Chaque proposition est relue avant d'apparaître dans les résultats.</p>

      <div className="mt-8 grid grid-cols-3 gap-3">
        {([['En attente', counts.pending], ['Validées', counts.approved], ['Refusées', counts.rejected]] as const).map(([l, v]) => (
          <div key={l} className="card px-4 py-4 text-center">
            <p className="font-serif text-3xl font-semibold text-brun-800">{rows ? v : '·'}</p>
            <p className="text-xs text-brun-500 sm:text-sm">{l}</p>
          </div>
        ))}
      </div>

      <div role="tablist" className="mt-8 flex gap-1 border-b border-sable-200">
        {([['propose', 'Proposer une alternative', PlusCircle], ['mine', 'Mes contributions', ListChecks]] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${tab === id ? 'border-ambre-500 text-brun-800' : 'border-transparent text-brun-500 hover:text-brun-800'}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'propose' ? (
        <ContributionForm onDone={() => { loadMine(); }} onSeeMine={() => setTab('mine')} />
      ) : (
        <MyContributions rows={rows} />
      )}
    </div>
  );
}

function MyContributions({ rows }: { rows: ContributionRow[] | null }) {
  if (!rows) return <p className="py-10 text-center text-brun-400">Chargement…</p>;
  if (!rows.length) return <p className="py-10 text-center text-brun-500">Vous n'avez encore proposé aucune alternative.</p>;
  return (
    <ul className="mt-6 space-y-3">
      {rows.map(({ alternative: a, perfume }) => (
        <li key={a.id} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm text-brun-400">
              Pour {perfume ? <Link className="underline-offset-4 hover:underline" to={`/parfum/${perfume.id}`}>{perfume.name}</Link> : 'parfum inconnu'}
              {perfume?.status === 'pending' && ' (nouvelle fiche)'}
            </p>
            <p className="mt-0.5 font-serif text-xl font-medium text-brun-800">{a.name} <span className="font-sans text-base font-normal text-brun-500">· {a.brand}</span></p>
            <p className="mt-1 line-clamp-2 text-sm text-brun-500">{a.explanation}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="font-serif text-xl font-semibold text-brun-700">{a.similarity_percent}%</span>
            <StatusBadge status={a.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const sentenceCount = (s: string) => s.split(/[.!?…]+/).filter((x) => x.trim().length > 2).length;

function ContributionForm({ onDone, onSeeMine }: { onDone: () => void; onSeeMine: () => void }) {
  const { profile } = useAuth();
  const [perfumes, setPerfumes] = useState<DiscontinuedPerfume[]>([]);
  const [perfumeQuery, setPerfumeQuery] = useState('');
  const [selected, setSelected] = useState<DiscontinuedPerfume | null>(null);
  const [creating, setCreating] = useState(false);
  // Nouveau parfum disparu
  const [np, setNp] = useState({ name: '', brand: '', year: '', description: '' });
  const [npTop, setNpTop] = useState<string[]>([]);
  const [npHeart, setNpHeart] = useState<string[]>([]);
  const [npBase, setNpBase] = useState<string[]>([]);
  // Alternative
  const [alt, setAlt] = useState({ brand: '', name: '', url: '', explanation: '' });
  const [percent, setPercent] = useState(80);
  const [common, setCommon] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    backend.listPerfumesForContribution().then(setPerfumes).catch(() => setPerfumes([]));
  }, [success]);

  const matches = useMemo(() => {
    const q = stripAccents(perfumeQuery.trim());
    return perfumes.filter((p) => !q || stripAccents(`${p.name} ${p.brand}`).includes(q)).slice(0, 8);
  }, [perfumes, perfumeQuery]);

  const suggestions = selected ? allNotes(selected) : [...npTop, ...npHeart, ...npBase];

  function reset() {
    setSelected(null);
    setPerfumeQuery('');
    setCreating(false);
    setNp({ name: '', brand: '', year: '', description: '' });
    setNpTop([]); setNpHeart([]); setNpBase([]);
    setAlt({ brand: '', name: '', url: '', explanation: '' });
    setPercent(80);
    setCommon([]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selected && !creating) return setError('Choisissez le parfum disparu, ou créez sa fiche.');
    if (sentenceCount(alt.explanation) > 3) return setError("L'explication doit tenir en 1 à 3 phrases.");
    let url = alt.url.trim();
    if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      new URL(url);
    } catch {
      return setError("Le lien vers la marque n'est pas valide.");
    }
    setBusy(true);
    try {
      let perfume = selected;
      if (!perfume) {
        const year = np.year ? Number(np.year) : null;
        perfume = await backend.createPerfume({
          name: np.name.trim(),
          brand: np.brand.trim(),
          year_discontinued: year && year > 1800 && year <= new Date().getFullYear() ? year : null,
          description: np.description.trim(),
          notes_top: npTop,
          notes_heart: npHeart,
          notes_base: npBase,
        });
      }
      await backend.createAlternative(
        {
          discontinued_perfume_id: perfume.id,
          name: alt.name.trim(),
          brand: alt.brand.trim(),
          brand_url: url,
          similarity_percent: percent,
          explanation: alt.explanation.trim(),
          common_notes: common,
        },
        profile?.display_name ?? null,
      );
      setSuccess(true);
      reset();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'envoi a échoué.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div className="card mt-6 animate-apparition p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-ambre-500" />
        <h2 className="mt-4 text-3xl font-medium">Merci pour votre contribution !</h2>
        <p className="mt-2 text-brun-500">Elle est en attente de validation. Vous serez visible dès qu'elle sera publiée.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="btn-ghost" onClick={onSeeMine}>Voir mes contributions</button>
          <button className="btn-primary" onClick={() => setSuccess(false)}>Proposer une autre alternative</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-8">
      {/* 1. Parfum disparu */}
      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-medium"><span className="text-ambre-500">1.</span> Le parfum disparu</h2>
        {selected ? (
          <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-creme-200 px-4 py-3">
            <div>
              <p className="font-medium text-brun-800">{selected.name}</p>
              <p className="text-sm text-brun-500">{selected.brand}{selected.status === 'pending' ? ' · fiche en attente' : ''}</p>
            </div>
            <button type="button" className="text-sm text-ambre-600 underline-offset-4 hover:underline" onClick={() => setSelected(null)}>Changer</button>
          </div>
        ) : creating ? (
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="np-name">Nom</label>
                <input id="np-name" className="input" required value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="np-brand">Marque</label>
                <input id="np-brand" className="input" required value={np.brand} onChange={(e) => setNp({ ...np, brand: e.target.value })} />
              </div>
            </div>
            <div className="sm:w-1/2">
              <label className="label" htmlFor="np-year">Année d'arrêt <span className="font-normal text-brun-400">(si connue)</span></label>
              <input id="np-year" className="input" inputMode="numeric" pattern="[0-9]{4}" placeholder="Ex. 2015" value={np.year} onChange={(e) => setNp({ ...np, year: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="np-desc">Description</label>
              <textarea id="np-desc" className="input resize-none" rows={3} required value={np.description} onChange={(e) => setNp({ ...np, description: e.target.value })} placeholder="Comment le décririez-vous à une cliente ?" />
            </div>
            <div className="grid gap-4">
              <div><label className="label" htmlFor="np-top">Notes de tête</label><TagInput id="np-top" value={npTop} onChange={setNpTop} /></div>
              <div><label className="label" htmlFor="np-heart">Notes de cœur</label><TagInput id="np-heart" value={npHeart} onChange={setNpHeart} /></div>
              <div><label className="label" htmlFor="np-base">Notes de fond</label><TagInput id="np-base" value={npBase} onChange={setNpBase} /></div>
            </div>
            <button type="button" className="text-sm text-brun-500 underline-offset-4 hover:underline" onClick={() => setCreating(false)}>Annuler, choisir dans la liste</button>
          </div>
        ) : (
          <div className="mt-4">
            <label className="label" htmlFor="perfume-pick">Rechercher dans la base</label>
            <input id="perfume-pick" className="input" placeholder="Nom ou marque…" value={perfumeQuery} onChange={(e) => setPerfumeQuery(e.target.value)} />
            <ul className="mt-2 max-h-64 divide-y divide-sable-100 overflow-auto rounded-2xl border border-sable-200 bg-white">
              {matches.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => { setSelected(p); setCommon([]); }} className="flex w-full items-baseline justify-between gap-3 px-4 py-2.5 text-left hover:bg-creme-200">
                    <span><span className="font-medium text-brun-800">{p.name}</span><span className="text-brun-500">, {p.brand}</span></span>
                    {p.status === 'pending' && <span className="text-xs text-ambre-600">en attente</span>}
                  </button>
                </li>
              ))}
              {!matches.length && <li className="px-4 py-3 text-sm text-brun-500">Aucun parfum trouvé.</li>}
            </ul>
            <button type="button" onClick={() => { setCreating(true); setNp((x) => ({ ...x, name: perfumeQuery })); }} className="btn-ghost btn-sm mt-4">
              <PlusCircle className="h-4 w-4" /> Il n'est pas dans la liste : créer sa fiche
            </button>
          </div>
        )}
      </section>

      {/* 2. Alternative */}
      <section className="card p-5 sm:p-7">
        <h2 className="text-2xl font-medium"><span className="text-ambre-500">2.</span> L'alternative actuelle que vous recommandez</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="alt-brand">Marque</label>
            <input id="alt-brand" className="input" required value={alt.brand} onChange={(e) => setAlt({ ...alt, brand: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="alt-name">Nom du parfum</label>
            <input id="alt-name" className="input" required value={alt.name} onChange={(e) => setAlt({ ...alt, name: e.target.value })} />
          </div>
        </div>
        <div className="mt-4">
          <label className="label" htmlFor="alt-url">Lien vers la page de la marque</label>
          <input id="alt-url" className="input" type="text" inputMode="url" required placeholder="https://…" value={alt.url} onChange={(e) => setAlt({ ...alt, url: e.target.value })} />
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="alt-pct">Ressemblance estimée</label>
            <span className="font-serif text-3xl font-semibold text-brun-800">{percent}%</span>
          </div>
          <input
            id="alt-pct"
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            onChange={(e) => setPercent(Number(e.target.value))}
            className="w-full accent-ambre-500"
          />
          <div className="mt-1 flex justify-between text-xs text-brun-400"><span>Lointain</span><span>Même famille</span><span>Quasi identique</span></div>
        </div>

        <div className="mt-6">
          <label className="label" htmlFor="alt-expl">En quoi est-il proche ? <span className="font-normal text-brun-400">(1 à 3 phrases)</span></label>
          <textarea
            id="alt-expl"
            className="input resize-none"
            rows={3}
            required
            minLength={15}
            maxLength={400}
            placeholder="Ex. Même fond ambré et boisé, un peu plus frais en tête."
            value={alt.explanation}
            onChange={(e) => setAlt({ ...alt, explanation: e.target.value })}
          />
          <p className={`mt-1 text-xs ${sentenceCount(alt.explanation) > 3 ? 'text-rose-700' : 'text-brun-400'}`}>
            {sentenceCount(alt.explanation)} phrase(s) · {alt.explanation.length}/400
          </p>
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="alt-notes">Notes communes</label>
          <TagInput id="alt-notes" value={common} onChange={setCommon} suggestions={suggestions} />
        </div>
      </section>

      {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900" role="alert">{error}</p>}
      <button className="btn-primary w-full py-4 text-base" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer ma proposition'}</button>
    </form>
  );
}
