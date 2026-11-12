import { Check, ExternalLink, Pencil, Sparkles, ThumbsDown, ThumbsUp, UserRound, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Badges';
import TagInput from '../components/TagInput';
import { backend } from '../lib/backend';
import type { Alternative, AlternativePatch, ContributionRow, ContributionStatus } from '../lib/types';

const STATUSES: { id: ContributionStatus; label: string }[] = [
  { id: 'pending', label: 'En attente' },
  { id: 'approved', label: 'Validées' },
  { id: 'rejected', label: 'Refusées' },
];

export default function AdminPage() {
  const [source, setSource] = useState<Alternative['source']>('advisor');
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'La mise à jour a échoué.');
    }
  }

  return (
    <div className="container-s max-w-5xl pb-10 pt-10 md:pt-14">
      <p className="eyebrow">Administration</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Modération</h1>
      <p className="mt-3 text-brun-500">Seules les contributions validées apparaissent dans les résultats publics.</p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-sable-100 p-1 sm:w-auto">
          {([['advisor', 'Conseillères', UserRound], ['ai', 'Suggestions IA', Sparkles]] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setSource(id)} className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${source === id ? 'bg-white text-brun-800 shadow-doux' : 'text-brun-500'}`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {STATUSES.map((s) => (
            <button key={s.id} onClick={() => setStatus(s.id)} className={`rounded-full px-3.5 py-1.5 text-sm transition ${status === s.id ? 'bg-brun-700 text-creme-50' : 'text-brun-500 hover:bg-sable-100'}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {source === 'ai' && (
        <p className="mt-4 rounded-2xl bg-sable-100/70 px-4 py-3 text-sm text-brun-600">
          Les suggestions IA générées lors des recherches sont conservées ici. Les valider les ajoute à la base, toujours avec le badge « Suggestion IA » et toujours après les recommandations de conseillères.
        </p>
      )}
      {error && <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900">{error}</p>}

      <div className="mt-6 space-y-4">
        {!rows && <p className="py-10 text-center text-brun-400">Chargement…</p>}
        {rows && !rows.length && <p className="card p-10 text-center text-brun-500">Rien à afficher ici.</p>}
        {rows?.map((r) => <AdminRow key={r.alternative.id} row={r} stats={stats[r.alternative.id]} onUpdate={update} />)}
      </div>
    </div>
  );
}

function AdminRow({ row, stats, onUpdate }: { row: ContributionRow; stats?: { up: number; down: number }; onUpdate: (id: string, p: AlternativePatch) => Promise<void> }) {
  const { alternative: a, perfume } = row;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ name: a.name, brand: a.brand, brand_url: a.brand_url ?? '', similarity_percent: a.similarity_percent, explanation: a.explanation, common_notes: a.common_notes });
  const [busy, setBusy] = useState(false);

  const act = async (p: AlternativePatch) => {
    setBusy(true);
    await onUpdate(a.id, p);
    setBusy(false);
  };

  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-brun-400">
            Alternative à{' '}
            {perfume ? (
              <Link to={`/parfum/${perfume.id}`} className="font-medium text-brun-600 underline-offset-4 hover:underline">{perfume.name} ({perfume.brand})</Link>
            ) : (
              <span className="italic">recherche libre (aucun parfum associé)</span>
            )}
            {perfume?.status === 'pending' && <span className="ml-2 rounded-full bg-ambre-300/25 px-2 py-0.5 text-xs text-ambre-700">nouvelle fiche, validée avec cette contribution</span>}
          </p>
          {!editing && (
            <h2 className="mt-1 text-2xl font-medium">{a.name} <span className="font-sans text-base font-normal text-brun-500">· {a.brand}</span></h2>
          )}
        </div>
        <div className="flex items-center gap-3">
          {stats && (
            <span className="inline-flex items-center gap-2 text-sm text-brun-500">
              <ThumbsUp className="h-3.5 w-3.5" /> {stats.up} <ThumbsDown className="ml-1 h-3.5 w-3.5" /> {stats.down}
            </span>
          )}
          <StatusBadge status={a.status} />
        </div>
      </div>

      {editing ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="input" aria-label="Nom" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <input className="input" aria-label="Marque" value={draft.brand} onChange={(e) => setDraft({ ...draft, brand: e.target.value })} />
          </div>
          <input className="input" aria-label="Lien marque" value={draft.brand_url} onChange={(e) => setDraft({ ...draft, brand_url: e.target.value })} />
          <div className="flex items-center gap-4">
            <input type="range" min={0} max={100} className="flex-1 accent-ambre-500" aria-label="Ressemblance" value={draft.similarity_percent} onChange={(e) => setDraft({ ...draft, similarity_percent: Number(e.target.value) })} />
            <span className="w-14 text-right font-serif text-2xl font-semibold">{draft.similarity_percent}%</span>
          </div>
          <textarea className="input resize-none" rows={3} aria-label="Explication" value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
          <TagInput value={draft.common_notes} onChange={(v) => setDraft({ ...draft, common_notes: v })} />
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className="btn-primary btn-sm" onClick={async () => { await act({ ...draft, brand_url: draft.brand_url || null }); setEditing(false); }}>Enregistrer</button>
            <button disabled={busy} className="btn-ambre btn-sm" onClick={() => act({ ...draft, brand_url: draft.brand_url || null, status: 'approved' })}>Enregistrer et valider</button>
            <button className="btn-ghost btn-sm" onClick={() => setEditing(false)}>Annuler</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brun-500">
            <span className="font-serif text-xl font-semibold text-brun-700">{a.similarity_percent}%</span>
            {a.contributor_name && <span>par {a.contributor_name}</span>}
            <span>{new Date(a.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            {a.brand_url && (
              <a href={a.brand_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ambre-600 hover:underline">
                lien <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {a.uncertain && <span className="rounded-full bg-sable-100 px-2 py-0.5 text-xs">IA incertaine</span>}
          </div>
          <p className="mt-3 leading-relaxed text-brun-600">{a.explanation}</p>
          {a.common_notes.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">{a.common_notes.map((n) => <span key={n} className="tag py-0.5 text-xs">{n}</span>)}</div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {a.status !== 'approved' && (
              <button disabled={busy} onClick={() => act({ status: 'approved' })} className="btn btn-sm bg-emerald-700 text-white hover:bg-emerald-800"><Check className="h-4 w-4" /> Valider</button>
            )}
            {a.status !== 'rejected' && (
              <button disabled={busy} onClick={() => act({ status: 'rejected' })} className="btn btn-sm border border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100"><X className="h-4 w-4" /> Refuser</button>
            )}
            <button disabled={busy} onClick={() => setEditing(true)} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" /> Modifier</button>
            {a.status !== 'pending' && (
              <button disabled={busy} onClick={() => act({ status: 'pending' })} className="btn-sm text-sm text-brun-500 underline-offset-4 hover:underline">Remettre en attente</button>
            )}
          </div>
        </>
      )}
    </article>
  );
}
