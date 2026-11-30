import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdvisorApplicationFields, { emptyApplication } from '../components/AdvisorApplicationFields';
import { useAuth } from '../context/AuthContext';
import { backend } from '../lib/backend';
import { queryToParams } from '../lib/search';
import type { SavedSearch } from '../lib/types';

const MODE_LABEL = { name: 'Par nom', memory: 'Souvenir', guided: 'Questionnaire' } as const;

export default function AccountPage() {
  const { profile, refresh } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<SavedSearch[] | null>(null);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [nameSaved, setNameSaved] = useState(false);
  const [applying, setApplying] = useState(false);
  const [application, setApplication] = useState(emptyApplication);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    backend.listSavedSearches().then(setHistory).catch(() => setHistory([]));
  }, []);

  if (!profile) return null;

  async function saveName(e: FormEvent) {
    e.preventDefault();
    await backend.updateDisplayName(name.trim());
    await refresh();
    setNameSaved(true);
  }

  async function apply(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await backend.applyAsAdvisor(application);
      await refresh();
      setApplying(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Envoi impossible.');
    }
  }

  async function remove() {
    setError(null);
    try {
      await backend.deleteAccount();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.');
    }
  }

  return (
    <div className="container-s max-w-3xl pb-10 pt-8 md:pt-14">
      <p className="eyebrow">Mon compte</p>
      <h1 className="mt-2 text-4xl font-medium sm:text-5xl">Bonjour{profile.display_name ? `, ${profile.display_name.split(',')[0]}` : ''}</h1>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-medium">Mes recherches</h2>
          <Link to="/recherche" className="btn-primary btn-sm">Nouvelle recherche</Link>
        </div>
        {!history ? (
          <p className="py-6 text-mauve-400">Chargement…</p>
        ) : history.length === 0 ? (
          <p className="card mt-4 p-6 text-mauve-500">Vos recherches apparaîtront ici. Elles ne sont visibles que par vous.</p>
        ) : (
          <ul className="mt-4 divide-y divide-amande-200 overflow-hidden rounded-3xl border border-amande-200 bg-white/80">
            {history.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <Clock className="h-4 w-4 shrink-0 text-mauve-300" />
                <Link to={`/resultats?${queryToParams(s.query).toString()}`} className="min-w-0 flex-1 group">
                  <span className="block truncate font-medium text-mauve-800 group-hover:text-cuivre-600">{s.label}</span>
                  <span className="text-xs text-mauve-400">
                    {MODE_LABEL[s.query.mode]} · {new Date(s.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                  </span>
                </Link>
                <ArrowRight className="hidden h-4 w-4 text-mauve-300 sm:block" />
                <button
                  aria-label={`Supprimer « ${s.label} » de l'historique`}
                  onClick={async () => {
                    await backend.deleteSavedSearch(s.id);
                    setHistory((h) => h?.filter((x) => x.id !== s.id) ?? null);
                  }}
                  className="rounded-full p-2 text-mauve-400 hover:bg-amande-100 hover:text-cuivre-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 grid gap-6 md:grid-cols-2">
        <form onSubmit={saveName} className="card p-5 sm:p-6">
          <h2 className="text-xl font-medium">Mes informations</h2>
          <p className="mt-1 text-sm text-mauve-500">{profile.email}</p>
          <label className="label mt-4" htmlFor="acc-name">Prénom ou nom affiché</label>
          <input id="acc-name" className="input" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setNameSaved(false); }} />
          <button className="btn-secondary btn-sm mt-3" disabled={!name.trim()}>{nameSaved ? 'Enregistré' : 'Enregistrer'}</button>
        </form>

        <div className="card p-5 sm:p-6">
          <h2 className="text-xl font-medium">Vous êtes conseillère ?</h2>
          {profile.advisor_status === 'pending' ? (
            <p className="mt-2 text-mauve-500">Votre candidature est en cours d'examen. Vous pourrez contribuer dès sa validation.</p>
          ) : profile.advisor_status === 'rejected' ? (
            <p className="mt-2 text-mauve-500">Votre candidature n'a pas été retenue. Écrivez-nous pour en savoir plus : contact@accordperdu.example</p>
          ) : profile.role === 'user' ? (
            <>
              <p className="mt-2 text-mauve-500">Partagez les équivalents que vous recommandez en boutique.</p>
              {!applying && <button className="btn-dark btn-sm mt-4" onClick={() => setApplying(true)}>Proposer ma candidature</button>}
            </>
          ) : (
            <Link to="/conseillere" className="btn-dark btn-sm mt-4">Mon espace conseillère</Link>
          )}
        </div>
      </section>

      {applying && (
        <form onSubmit={apply} className="card mt-6 animate-apparition p-5 sm:p-6">
          <h2 className="mb-4 text-xl font-medium">Ma candidature conseillère</h2>
          <AdvisorApplicationFields value={application} onChange={setApplication} />
          <div className="mt-5 flex gap-2">
            <button className="btn-primary btn-sm">Envoyer</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setApplying(false)}>Annuler</button>
          </div>
        </form>
      )}

      <section className="mt-12 rounded-3xl border border-cuivre-300/60 bg-cuivre-100/40 p-5 sm:p-6">
        <h2 className="text-xl font-medium">Supprimer mon compte</h2>
        <p className="mt-2 text-sm text-mauve-600">
          Votre compte, votre historique et vos informations personnelles seront effacés définitivement. Les recommandations déjà publiées restent visibles, sans votre nom.
        </p>
        <label className="label mt-4" htmlFor="del">Pour confirmer, tapez SUPPRIMER</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="del" className="input sm:max-w-xs" value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} autoComplete="off" />
          <button onClick={remove} disabled={confirmDelete.trim().toUpperCase() !== 'SUPPRIMER'} className="btn btn-sm bg-cuivre-600 text-white hover:bg-cuivre-700">
            <Trash2 className="h-4 w-4" /> Supprimer définitivement
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-cuivre-700" role="alert">{error}</p>}
      </section>
    </div>
  );
}
