import { BarChart3, Check, ExternalLink, FilePen, Pencil, Sparkles, ThumbsDown, ThumbsUp, UserCheck, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Badges';
import TagInput from '../components/TagInput';
import { backend, isDemo } from '../lib/backend';
import { GUIDED_FAMILIES, TIER_LABEL } from '../lib/notes';
import { formatPrice } from '../lib/search';
import type { AdminStats, Alternative, AlternativePatch, ContributionRow, ContributionStatus, DiscontinuedPerfume, PerfumeEditRow, Profile } from '../lib/types';

type Tab = 'stats' | 'advisors' | 'contributions' | 'fiches' | 'ai';

const STATUSES: { id: ContributionStatus; label: string }[] = [
  { id: 'pending', label: 'En attente' },
  { id: 'approved', label: 'Validées' },
  { id: 'rejected', label: 'Refusées' },
];

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('stats');
  const [stats, setStats] = useState<AdminStats | null>(null);

  const loadStats = useCallback(() => {
    backend.getStats().then(setStats).catch(() => setStats(null));
  }, []);
  useEffect(loadStats, [loadStats, tab]);

  const p = stats?.pending;
  const TABS: [Tab, string, typeof BarChart3, number | undefined][] = [
    ['stats', 'Statistiques', BarChart3, undefined],
    ['advisors', 'Conseillères', UserCheck, p?.advisors],
    ['contributions', 'Contributions', UserRound, p?.alternatives],
    ['fiches', 'Fiches', FilePen, p ? p.perfumes + p.edits : undefined],
    ['ai', 'Suggestions IA', Sparkles, undefined],
  ];

  return (
    <div className="container-s max-w-5xl pb-10 pt-8 md:pt-14">
      <p className="eyebrow">Administration</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Tableau de bord</h1>

      <div role="tablist" className="mt-8 flex gap-1 overflow-x-auto border-b border-amande-200">
        {TABS.map(([id, label, Icon, count]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition sm:px-4 ${tab === id ? 'border-cuivre-500 text-mauve-800' : 'border-transparent text-mauve-500 hover:text-mauve-800'}`}
          >
            <Icon className="h-4 w-4" /> {label}
            {!!count && <span className="rounded-full bg-cuivre-500 px-1.5 text-[11px] font-semibold text-white">{count}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'stats' && <StatsView stats={stats} />}
        {tab === 'advisors' && <AdvisorsView onChange={loadStats} />}
        {tab === 'contributions' && <ContributionsView source="advisor" onChange={loadStats} />}
        {tab === 'fiches' && <FichesView onChange={loadStats} />}
        {tab === 'ai' && <ContributionsView source="ai" onChange={loadStats} />}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Statistiques
// ---------------------------------------------------------------------------
function Tile({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-mauve-400">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-mauve-800 sm:text-4xl">{value}</p>
      {sub && <p className="mt-1 text-xs text-mauve-500">{sub}</p>}
    </div>
  );
}

const MODE_LABEL: Record<string, string> = { name: 'Par nom', memory: 'Souvenir', guided: 'Questionnaire' };

function StatsView({ stats }: { stats: AdminStats | null }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!stats) return <p className="py-10 text-center text-mauve-400">Chargement…</p>;
  const s = stats;
  const max = Math.max(1, ...s.searches.perDay.map((d) => d.count));
  const ctr = s.searches.last30 ? Math.round((s.clicks.last30 / s.searches.last30) * 100) : 0;
  const fbTotal = s.feedback.helpful + s.feedback.notHelpful;
  const modeTotal = Object.values(s.searches.byMode).reduce((a, b) => a + b, 0) || 1;
  const hovered = hover !== null ? s.searches.perDay[hover] : null;

  return (
    <div className="space-y-6">
      {isDemo && <p className="rounded-2xl bg-amande-100 px-4 py-2.5 text-sm text-mauve-600">Mode démo : activité fictive générée pour illustrer le tableau de bord.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Recherches" value={s.searches.last30} sub={`30 derniers jours · ${s.searches.total} au total`} />
        <Tile label="Comptes créés" value={s.accounts.last30} sub={`30 j · ${s.accounts.users} comptes dont ${s.accounts.advisors} conseillères`} />
        <Tile label="Clics vers les marques" value={s.clicks.last30} sub={`30 j · ${ctr} % des recherches`} />
        <Tile label="Retours positifs" value={fbTotal ? `${Math.round((s.feedback.helpful / fbTotal) * 100)} %` : '·'} sub={`${fbTotal} avis « utile / pas pertinent »`} />
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-sans text-base font-semibold text-mauve-800">Recherches par jour, 14 derniers jours</h2>
          <p className="text-sm tabular-nums text-mauve-500" aria-live="polite">
            {hovered ? `${new Date(hovered.day).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} : ${hovered.count} recherche${hovered.count > 1 ? 's' : ''}` : `${s.searches.last7} sur les 7 derniers jours`}
          </p>
        </div>
        <div className="relative mt-5 h-44">
          {[0.5, 1].map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-dashed border-amande-200" style={{ bottom: `${t * 100}%` }}>
              <span className="absolute -top-2.5 right-0 bg-white/80 pl-1 text-[11px] tabular-nums text-mauve-400">{Math.round(max * t)}</span>
            </div>
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px] border-b border-amande-300 pr-7">
            {s.searches.perDay.map((d, i) => (
              <button
                key={d.day}
                type="button"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="group flex h-full flex-1 items-end"
                aria-label={`${d.day} : ${d.count} recherches`}
              >
                <span
                  className={`block w-full rounded-t-[4px] transition-colors ${hover === i ? 'bg-cuivre-500' : 'bg-mauve-500'}`}
                  style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 2 : 0 }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-2 flex justify-between pr-7 text-[11px] text-mauve-400">
          <span>{new Date(s.searches.perDay[0]?.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
          <span>Aujourd'hui</span>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold text-mauve-800">Modes de recherche</h2>
          <ul className="mt-4 space-y-3">
            {Object.entries(MODE_LABEL).map(([k, label]) => {
              const n = s.searches.byMode[k] ?? 0;
              return (
                <li key={k}>
                  <div className="flex justify-between text-sm"><span className="text-mauve-600">{label}</span><span className="tabular-nums text-mauve-800">{n} · {Math.round((n / modeTotal) * 100)} %</span></div>
                  <div className="mt-1 h-2 rounded-full bg-amande-100"><div className="h-2 rounded-full bg-mauve-500" style={{ width: `${(n / modeTotal) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="card p-5 sm:p-6">
          <h2 className="font-sans text-base font-semibold text-mauve-800">Parfums disparus les plus recherchés</h2>
          {s.topPerfumes.length ? (
            <ol className="mt-4 space-y-2">
              {s.topPerfumes.map((t, i) => (
                <li key={t.name} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-mauve-700"><span className="mr-2 tabular-nums text-mauve-400">{i + 1}.</span>{t.name}</span>
                  <span className="tabular-nums text-mauve-800">{t.count}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-mauve-500">Pas encore de recherche par nom.</p>
          )}
        </section>
      </div>

      <section className="card p-5 sm:p-6">
        <h2 className="font-sans text-base font-semibold text-mauve-800">À traiter</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <li><span className="font-serif text-2xl font-semibold tabular-nums text-mauve-800">{s.pending.advisors}</span><br /><span className="text-mauve-500">candidatures</span></li>
          <li><span className="font-serif text-2xl font-semibold tabular-nums text-mauve-800">{s.pending.alternatives}</span><br /><span className="text-mauve-500">contributions</span></li>
          <li><span className="font-serif text-2xl font-semibold tabular-nums text-mauve-800">{s.pending.perfumes}</span><br /><span className="text-mauve-500">nouvelles fiches</span></li>
          <li><span className="font-serif text-2xl font-semibold tabular-nums text-mauve-800">{s.pending.edits}</span><br /><span className="text-mauve-500">modifications</span></li>
        </ul>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Conseillères
// ---------------------------------------------------------------------------
function StatusFilter({ value, onChange, labels }: { value: ContributionStatus; onChange: (v: ContributionStatus) => void; labels?: string[] }) {
  return (
    <div className="flex gap-1">
      {STATUSES.map((s, i) => (
        <button key={s.id} onClick={() => onChange(s.id)} className={`rounded-full px-3.5 py-1.5 text-sm transition ${value === s.id ? 'bg-mauve-500 text-white' : 'text-mauve-500 hover:bg-amande-100'}`}>
          {labels?.[i] ?? s.label}
        </button>
      ))}
    </div>
  );
}

function AdvisorsView({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<ContributionStatus>('pending');
  const [rows, setRows] = useState<Profile[] | null>(null);
  const load = useCallback(() => {
    setRows(null);
    backend.listAdvisorApplications(status).then(setRows).catch(() => setRows([]));
  }, [status]);
  useEffect(load, [load]);

  async function set(id: string, s: 'approved' | 'rejected') {
    await backend.setAdvisorStatus(id, s);
    load();
    onChange();
  }

  return (
    <div>
      <StatusFilter value={status} onChange={setStatus} labels={['À valider', 'Validées', 'Refusées']} />
      <div className="mt-4 space-y-3">
        {!rows && <p className="py-8 text-center text-mauve-400">Chargement…</p>}
        {rows && !rows.length && <p className="card p-8 text-center text-mauve-500">Aucune candidature ici.</p>}
        {rows?.map((p) => {
          const a = p.advisor_application;
          return (
            <article key={p.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-medium">{p.display_name ?? 'Sans nom'}</h2>
                  {p.email && <p className="text-sm text-mauve-500">{p.email}</p>}
                </div>
                <span className="text-xs text-mauve-400">Inscrite le {new Date(p.created_at).toLocaleDateString('fr-FR')}</span>
              </div>
              {a ? (
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  <div><dt className="inline text-mauve-400">Boutique : </dt><dd className="inline text-mauve-700">{a.shop_name}, {a.city}</dd></div>
                  <div><dt className="inline text-mauve-400">Enseigne : </dt><dd className="inline text-mauve-700">{a.shop_type.join(', ') || '·'}</dd></div>
                  <div><dt className="inline text-mauve-400">Spécialités : </dt><dd className="inline text-mauve-700">{a.specialties.map((id) => GUIDED_FAMILIES.find((f) => f.id === id)?.label ?? id).join(', ') || '·'}</dd></div>
                  <div><dt className="inline text-mauve-400">Expérience : </dt><dd className="inline text-mauve-700">{a.years_experience !== null ? `${a.years_experience} an(s)` : '·'}</dd></div>
                  {a.message && <div className="sm:col-span-2"><dt className="inline text-mauve-400">Message : </dt><dd className="inline italic text-mauve-700">« {a.message} »</dd></div>}
                </dl>
              ) : (
                <p className="mt-2 text-sm text-mauve-500">Pas de candidature détaillée.</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {p.advisor_status !== 'approved' && <button onClick={() => set(p.id, 'approved')} className="btn btn-sm bg-mousse-500 text-white hover:bg-mousse-600"><Check className="h-4 w-4" /> Valider la conseillère</button>}
                {p.advisor_status !== 'rejected' && <button onClick={() => set(p.id, 'rejected')} className="btn btn-sm border border-cuivre-300 bg-cuivre-100 text-cuivre-700 hover:bg-cuivre-100/70"><X className="h-4 w-4" /> Refuser</button>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Contributions (conseillères et IA)
// ---------------------------------------------------------------------------
function ContributionsView({ source, onChange }: { source: Alternative['source']; onChange: () => void }) {
  const [status, setStatus] = useState<ContributionStatus>('pending');
  const [rows, setRows] = useState<ContributionRow[] | null>(null);
  const [stats, setStats] = useState<Record<string, { up: number; down: number }>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setRows(null);
    backend.listContributions(status, source).then(setRows).catch((e) => { setError(String(e.message ?? e)); setRows([]); });
    backend.feedbackStats().then(setStats).catch(() => setStats({}));
  }, [status, source]);
  useEffect(load, [load]);

  async function update(id: string, patch: AlternativePatch) {
    setError(null);
    try {
      await backend.updateAlternative(id, patch);
      if (patch.status && patch.status !== status) setRows((r) => r?.filter((x) => x.alternative.id !== id) ?? null);
      else load();
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'La mise à jour a échoué.');
    }
  }

  return (
    <div>
      <StatusFilter value={status} onChange={setStatus} />
      {source === 'ai' && (
        <p className="mt-4 rounded-2xl bg-amande-100 px-4 py-3 text-sm text-mauve-600">
          Les suggestions IA générées lors des recherches sont conservées ici. Les valider les ajoute à la base, toujours avec le badge « Suggestion IA » et après les recommandations des conseillères.
        </p>
      )}
      {error && <p className="mt-4 rounded-2xl bg-cuivre-100 px-4 py-3 text-sm text-cuivre-700">{error}</p>}
      <div className="mt-4 space-y-4">
        {!rows && <p className="py-8 text-center text-mauve-400">Chargement…</p>}
        {rows && !rows.length && <p className="card p-8 text-center text-mauve-500">Rien à afficher ici.</p>}
        {rows?.map((r) => <AdminRow key={r.alternative.id} row={r} stats={stats[r.alternative.id]} onUpdate={update} />)}
      </div>
    </div>
  );
}

function AdminRow({ row, stats, onUpdate }: { row: ContributionRow; stats?: { up: number; down: number }; onUpdate: (id: string, p: AlternativePatch) => Promise<void> }) {
  const { alternative: a, perfume } = row;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: a.name, brand: a.brand, brand_url: a.brand_url ?? '', similarity_percent: a.similarity_percent, explanation: a.explanation, common_notes: a.common_notes, price_min: a.price_min, price_max: a.price_max });
  const [busy, setBusy] = useState(false);
  const price = formatPrice(a);

  const act = async (p: AlternativePatch) => {
    setBusy(true);
    await onUpdate(a.id, p);
    setBusy(false);
  };
  const draftPatch = (): AlternativePatch => ({ ...draft, brand_url: draft.brand_url || null });

  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-mauve-400">
            Alternative à{' '}
            {perfume ? <Link to={`/parfum/${perfume.id}`} className="font-medium text-mauve-600 underline-offset-4 hover:underline">{perfume.name} ({perfume.brand})</Link> : <span className="italic">recherche libre</span>}
            {perfume?.status === 'pending' && <span className="ml-2 rounded-full bg-amande-100 px-2 py-0.5 text-xs text-mauve-700">nouvelle fiche, validée avec cette contribution</span>}
          </p>
          {!editing && <h2 className="mt-1 text-2xl font-medium">{a.name} <span className="font-sans text-base font-normal text-mauve-500">· {a.brand}</span></h2>}
        </div>
        <div className="flex items-center gap-3">
          {stats && <span className="inline-flex items-center gap-2 text-sm tabular-nums text-mauve-500"><ThumbsUp className="h-3.5 w-3.5" /> {stats.up} <ThumbsDown className="ml-1 h-3.5 w-3.5" /> {stats.down}</span>}
          <StatusBadge status={a.status} />
        </div>
      </div>

      {editing ? (
        <div className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" aria-label="Nom" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <input className="input" aria-label="Marque" value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} />
          </div>
          <input className="input" aria-label="Lien marque" value={draft.brand_url} onChange={(e) => setDraft({ ...draft, brand_url: e.target.value })} />
          <div className="flex items-center gap-4">
            <input type="range" min={0} max={100} className="flex-1 accent-mousse-500" aria-label="Ressemblance" value={draft.similarity_percent} onChange={(e) => setDraft({ ...draft, similarity_percent: Number(e.target.value) })} />
            <span className="w-14 text-right font-serif text-2xl font-semibold">{draft.similarity_percent}%</span>
          </div>
          <div className="flex items-center gap-2">
            <input className="input w-28" type="number" aria-label="Prix minimum" value={draft.price_min ?? ''} onChange={(e) => setDraft({ ...draft, price_min: e.target.value ? Number(e.target.value) : null })} />
            <span className="text-mauve-400">à</span>
            <input className="input w-28" type="number" aria-label="Prix maximum" value={draft.price_max ?? ''} onChange={(e) => setDraft({ ...draft, price_max: e.target.value ? Number(e.target.value) : null })} />
            <span className="text-mauve-400">€</span>
          </div>
          <textarea className="input resize-none" rows={3} aria-label="Explication" value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
          <TagInput value={draft.common_notes} onChange={(v) => setDraft({ ...draft, common_notes: v })} />
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className="btn-secondary btn-sm" onClick={async () => { await act(draftPatch()); setEditing(false); }}>Enregistrer</button>
            <button disabled={busy} className="btn-primary btn-sm" onClick={() => act({ ...draftPatch(), status: 'approved' })}>Enregistrer et valider</button>
            <button className="btn-ghost btn-sm" onClick={() => setEditing(false)}>Annuler</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mauve-500">
            <span className="font-serif text-xl font-semibold text-mauve-700">{a.similarity_percent}%</span>
            {price && <span>{price}</span>}
            {a.contributor_name && <span>par {a.contributor_name}</span>}
            <span>{new Date(a.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            {a.brand_url && <a href={a.brand_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-cuivre-600 hover:underline">lien <ExternalLink className="h-3 w-3" /></a>}
            {a.uncertain && <span className="rounded-full bg-amande-100 px-2 py-0.5 text-xs">IA incertaine</span>}
          </div>
          <p className="mt-3 leading-relaxed text-mauve-600">{a.explanation}</p>
          {(a.common_notes.length > 0 || a.where_to_buy.length > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {a.common_notes.map((n) => <span key={n} className="tag py-0.5 text-xs">{n}</span>)}
              {a.where_to_buy.map((w) => <span key={w} className="tag border-mauve-200 bg-mauve-50 py-0.5 text-xs">{w}</span>)}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {a.status !== 'approved' && <button disabled={busy} onClick={() => act({ status: 'approved' })} className="btn btn-sm bg-mousse-500 text-white hover:bg-mousse-600"><Check className="h-4 w-4" /> Valider</button>}
            {a.status !== 'rejected' && <button disabled={busy} onClick={() => act({ status: 'rejected' })} className="btn btn-sm border border-cuivre-300 bg-cuivre-100 text-cuivre-700 hover:bg-cuivre-100/70"><X className="h-4 w-4" /> Refuser</button>}
            <button disabled={busy} onClick={() => setEditing(true)} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" /> Modifier</button>
            {a.status !== 'pending' && <button disabled={busy} onClick={() => act({ status: 'pending' })} className="btn-sm text-sm text-mauve-500 underline-offset-4 hover:underline">Remettre en attente</button>}
          </div>
        </>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Fiches : nouvelles fiches et propositions de modification
// ---------------------------------------------------------------------------
function FichesView({ onChange }: { onChange: () => void }) {
  const [pendingPerfumes, setPendingPerfumes] = useState<DiscontinuedPerfume[] | null>(null);
  const [edits, setEdits] = useState<PerfumeEditRow[] | null>(null);

  const load = useCallback(() => {
    backend.listPerfumesByStatus('pending').then(setPendingPerfumes).catch(() => setPendingPerfumes([]));
    backend.listPerfumeEdits('pending').then(setEdits).catch(() => setEdits([]));
  }, []);
  useEffect(load, [load]);

  const FIELD: Record<string, string> = { name: 'Nom', brand: 'Marque', year_discontinued: "Année d'arrêt", description: 'Description', notes_top: TIER_LABEL.top, notes_heart: TIER_LABEL.heart, notes_base: TIER_LABEL.base };
  const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') || '·' : v === null || v === undefined || v === '' ? '·' : String(v));

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-2xl font-medium">Propositions de modification</h2>
        <div className="mt-4 space-y-3">
          {edits && !edits.length && <p className="card p-6 text-center text-mauve-500">Aucune proposition en attente.</p>}
          {edits?.map(({ edit, perfume }) => (
            <article key={edit.id} className="card p-5">
              <p className="text-sm text-mauve-400">
                {perfume ? <Link to={`/parfum/${perfume.id}`} className="font-medium text-mauve-700 underline-offset-4 hover:underline">{perfume.name}</Link> : 'Fiche'} · proposé par {edit.proposed_by_name ?? 'une conseillère'}
              </p>
              <dl className="mt-3 space-y-2 text-sm">
                {Object.entries(edit.changes).map(([k, v]) => (
                  <div key={k} className="grid gap-1 sm:grid-cols-[9rem_1fr]">
                    <dt className="text-mauve-400">{FIELD[k] ?? k}</dt>
                    <dd>
                      <span className="text-mauve-400 line-through">{show(perfume?.[k as keyof DiscontinuedPerfume])}</span>
                      <span className="mx-1.5 text-mauve-300">→</span>
                      <span className="font-medium text-mauve-800">{show(v)}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex gap-2">
                <button onClick={async () => { await backend.resolvePerfumeEdit(edit.id, true); load(); onChange(); }} className="btn btn-sm bg-mousse-500 text-white hover:bg-mousse-600"><Check className="h-4 w-4" /> Appliquer</button>
                <button onClick={async () => { await backend.resolvePerfumeEdit(edit.id, false); load(); onChange(); }} className="btn btn-sm border border-cuivre-300 bg-cuivre-100 text-cuivre-700"><X className="h-4 w-4" /> Refuser</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-medium">Nouvelles fiches</h2>
        <p className="mt-1 text-sm text-mauve-500">Une fiche est aussi validée automatiquement quand vous validez une contribution qui s'y rattache.</p>
        <div className="mt-4 space-y-3">
          {pendingPerfumes && !pendingPerfumes.length && <p className="card p-6 text-center text-mauve-500">Aucune nouvelle fiche en attente.</p>}
          {pendingPerfumes?.map((p) => (
            <article key={p.id} className="card p-5">
              <h3 className="text-xl font-medium">{p.name} <span className="font-sans text-sm font-normal text-mauve-500">· {p.brand}{p.year_discontinued ? `, arrêté en ${p.year_discontinued}` : ''}</span></h3>
              <p className="mt-2 text-sm text-mauve-600">{p.description}</p>
              <p className="mt-2 text-xs text-mauve-400">{[...p.notes_top, ...p.notes_heart, ...p.notes_base].join(' · ')}</p>
              <div className="mt-4 flex gap-2">
                <button onClick={async () => { await backend.setPerfumeStatus(p.id, 'approved'); load(); onChange(); }} className="btn btn-sm bg-mousse-500 text-white hover:bg-mousse-600"><Check className="h-4 w-4" /> Publier la fiche</button>
                <button onClick={async () => { await backend.setPerfumeStatus(p.id, 'rejected'); load(); onChange(); }} className="btn btn-sm border border-cuivre-300 bg-cuivre-100 text-cuivre-700"><X className="h-4 w-4" /> Refuser</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
