import { BookOpen, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { backend, isDemo } from '../lib/backend';
import { DEMO_ACCOUNTS } from '../lib/backend/demo';

/** /conseilleres : présentation + inscription ; /connexion : connexion. */
export default function AuthPage({ initialMode }: { initialMode: 'signin' | 'signup' }) {
  const { profile, loading } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (!loading && profile && !confirmSent) {
    return <Navigate to={from ?? (profile.role === 'admin' ? '/admin' : '/conseillere')} replace />;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        await backend.signIn(email, password);
      } else {
        if (password.length < 8 && !isDemo) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
        const r = await backend.signUp(email, password, displayName.trim());
        if (r.needsConfirmation) {
          setConfirmSent(true);
          return;
        }
        navigate('/conseillere');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(email: string) {
    setBusy(true);
    try {
      await backend.signIn(email, 'demo');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-s grid gap-12 pb-10 pt-10 md:grid-cols-2 md:pt-16">
      <div className="animate-apparition">
        <p className="eyebrow">Espace conseillère</p>
        <h1 className="mt-3 text-4xl font-medium leading-tight sm:text-5xl">Votre mémoire olfactive peut tout changer</h1>
        <p className="mt-5 text-lg leading-relaxed text-brun-500">
          Chaque jour, des clientes repartent sans solution parce que leur parfum a disparu. Partagez les équivalents que vous
          recommandez : ils seront mis en avant avant toute suggestion automatique.
        </p>
        <ul className="mt-8 space-y-4">
          {[
            [BookOpen, 'Proposez une alternative en 2 minutes', 'Parfum disparu, alternative actuelle, pourcentage de ressemblance et quelques mots.'],
            [ShieldCheck, 'Chaque contribution est relue', 'Rien n’est publié sans validation : la base reste fiable.'],
            [Users, 'Votre expertise est reconnue', 'Vos recommandations portent le badge « Recommandé par une conseillère ».'],
          ].map(([Icon, title, text]) => {
            const I = Icon as typeof BookOpen;
            return (
              <li key={title as string} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-poudre-100 text-brun-700"><I className="h-4 w-4" /></span>
                <div>
                  <p className="font-medium text-brun-800">{title as string}</p>
                  <p className="text-brun-500">{text as string}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card h-fit p-6 sm:p-8">
        {confirmSent ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-ambre-500" />
            <h2 className="mt-4 text-3xl font-medium">Vérifiez vos emails</h2>
            <p className="mt-3 text-brun-500">Nous vous avons envoyé un lien de confirmation à <strong>{email}</strong>. Cliquez dessus pour activer votre compte conseillère.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-sable-100 p-1">
              {(['signup', 'signin'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setError(null); }}
                  className={`rounded-full py-2 text-sm font-medium transition ${mode === m ? 'bg-white text-brun-800 shadow-doux' : 'text-brun-500'}`}
                >
                  {m === 'signup' ? 'Créer un compte' : 'Se connecter'}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="label" htmlFor="dn">Nom affiché</label>
                  <input id="dn" className="input" required placeholder="Ex. Camille, conseillère à Lyon" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} />
                  <p className="mt-1 text-xs text-brun-400">Visible sur vos recommandations publiées.</p>
                </div>
              )}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="pw">Mot de passe</label>
                <input id="pw" type="password" required autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900" role="alert">{error}</p>}
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Un instant…' : mode === 'signup' ? 'Créer mon compte conseillère' : 'Se connecter'}
              </button>
              {mode === 'signup' && (
                <p className="text-center text-xs text-brun-400">
                  En créant un compte, vous acceptez nos <Link to="/mentions-legales" className="underline">conditions</Link>. Le grand public n'a pas besoin de compte pour rechercher.
                </p>
              )}
            </form>

            {isDemo && (
              <div className="mt-6 rounded-2xl border border-dashed border-ambre-300 bg-ambre-300/10 p-4">
                <p className="text-sm font-medium text-brun-700">Mode démo : connexion rapide</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((a) => (
                    <button key={a.email} disabled={busy} onClick={() => demoLogin(a.email)} className="btn-ghost btn-sm">{a.label}</button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-brun-400">Mot de passe des comptes démo : « demo ».</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
