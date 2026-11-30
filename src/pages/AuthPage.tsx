import { BookOpen, CheckCircle2, History, ShieldCheck, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AdvisorApplicationFields, { emptyApplication } from '../components/AdvisorApplicationFields';
import { useAuth } from '../context/AuthContext';
import { backend, isDemo } from '../lib/backend';
import { DEMO_ACCOUNTS } from '../lib/backend/demo';

type Mode = 'signin' | 'signup' | 'advisor';

/** /connexion, /inscription (grand public) et /conseilleres (candidature conseillère). */
export default function AuthPage({ initialMode }: { initialMode: Mode }) {
  const { profile, loading } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(false);
  const [certify, setCertify] = useState(false);
  const [application, setApplication] = useState(emptyApplication);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (!loading && profile && !confirmSent) {
    const home = profile.role === 'admin' ? '/admin' : profile.role === 'advisor' || profile.advisor_status === 'pending' ? '/conseillere' : '/compte';
    return <Navigate to={from ?? home} replace />;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        await backend.signIn(email, password);
        return;
      }
      if (password.length < 8 && !isDemo) throw new Error('Le mot de passe doit contenir au moins 8 caractères.');
      if (!consent) throw new Error('Merci d’accepter les conditions et la politique de confidentialité.');
      if (mode === 'advisor' && !certify) throw new Error('Merci de certifier que vous exercez comme conseillère en parfumerie.');
      const r = await backend.signUp({
        email,
        password,
        displayName: displayName.trim(),
        consent,
        advisorApplication: mode === 'advisor' ? application : undefined,
      });
      if (r.needsConfirmation) {
        setConfirmSent(true);
        return;
      }
      navigate(mode === 'advisor' ? '/conseillere' : '/compte');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin(mail: string) {
    setBusy(true);
    try {
      await backend.signIn(mail, 'demo');
    } finally {
      setBusy(false);
    }
  }

  const intro =
    mode === 'advisor'
      ? {
          eyebrow: 'Conseillères en parfumerie',
          title: 'Votre mémoire olfactive peut tout changer',
          text: "Chaque jour, des clientes repartent sans solution parce que leur parfum a disparu. Partagez les équivalents que vous recommandez : ils passeront avant toute suggestion automatique.",
          points: [
            [BookOpen, 'Proposez une alternative en 2 minutes', 'Parfum disparu, alternative actuelle, ressemblance, prix et enseignes.'],
            [ShieldCheck, 'Un espace de confiance', 'Chaque conseillère et chaque contribution sont validées avant publication.'],
            [Users, 'Votre expertise reconnue', 'Vos recommandations portent le badge « Recommandé par une conseillère ».'],
          ],
        }
      : {
          eyebrow: 'Votre compte',
          title: 'Gardez la trace de vos recherches',
          text: 'Un compte gratuit pour retrouver vos recherches et partager facilement une idée cadeau. Aucun compte n’est nécessaire pour chercher.',
          points: [
            [History, 'Historique', 'Retrouvez vos recherches et leurs résultats en un geste.'],
            [ShieldCheck, 'Vos données vous appartiennent', 'Vous pouvez supprimer votre compte à tout moment depuis votre espace.'],
          ],
        };

  return (
    <div className="container-s grid gap-10 pb-10 pt-8 md:grid-cols-[1fr_1.1fr] md:pt-14">
      <div className="animate-apparition">
        <p className="eyebrow">{intro.eyebrow}</p>
        <h1 className="mt-3 text-4xl font-medium leading-tight sm:text-5xl">{intro.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-mauve-500">{intro.text}</p>
        <ul className="mt-8 space-y-4">
          {intro.points.map(([Icon, title, text]) => {
            const I = Icon as typeof BookOpen;
            return (
              <li key={title as string} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mousse-100 text-mousse-700"><I className="h-4 w-4" /></span>
                <div>
                  <p className="font-medium text-mauve-800">{title as string}</p>
                  <p className="text-mauve-500">{text as string}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card h-fit p-5 sm:p-8">
        {confirmSent ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-mousse-500" />
            <h2 className="mt-4 text-3xl font-medium">Vérifiez vos emails</h2>
            <p className="mt-3 text-mauve-500">Nous vous avons envoyé un lien de confirmation à <strong>{email}</strong>.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-amande-100 p-1 text-center">
              {([
                ['signin', 'Connexion'],
                ['signup', 'Créer un compte'],
                ['advisor', 'Conseillère'],
              ] as const).map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => { setMode(m); setError(null); }}
                  className={`rounded-full px-1 py-2 text-[13px] font-medium transition sm:text-sm ${mode === m ? 'bg-white text-mauve-800 shadow-doux' : 'text-mauve-500'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode !== 'signin' && (
                <div>
                  <label className="label" htmlFor="dn">{mode === 'advisor' ? 'Nom affiché sur vos recommandations' : 'Prénom'}</label>
                  <input id="dn" className="input" required placeholder={mode === 'advisor' ? 'Ex. Camille, conseillère à Lyon' : 'Ex. Claire'} value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} />
                </div>
              )}
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="pw">Mot de passe</label>
                <input id="pw" type="password" required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
                {mode !== 'signin' && <p className="mt-1 text-xs text-mauve-400">8 caractères minimum.</p>}
              </div>

              {mode === 'advisor' && (
                <div className="rounded-2xl border border-amande-200 bg-lin-50 p-4">
                  <p className="mb-3 font-serif text-xl text-mauve-800">Votre candidature</p>
                  <AdvisorApplicationFields value={application} onChange={setApplication} />
                  <label className="mt-4 flex gap-2.5 text-sm text-mauve-700">
                    <input type="checkbox" checked={certify} onChange={(e) => setCertify(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-mauve-500" />
                    Je certifie exercer comme conseillère en parfumerie. Mon compte sera activé après validation par l'équipe.
                  </label>
                </div>
              )}

              {mode !== 'signin' && (
                <label className="flex gap-2.5 text-sm text-mauve-700">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-mauve-500" />
                  <span>
                    J'accepte les <Link to="/mentions-legales" className="underline">conditions d'utilisation</Link> et la{' '}
                    <Link to="/confidentialite" className="underline">politique de confidentialité</Link>. Mes données servent uniquement à faire fonctionner mon compte.
                  </span>
                </label>
              )}

              {error && <p className="rounded-2xl bg-cuivre-100 px-4 py-3 text-sm text-cuivre-700" role="alert">{error}</p>}
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Un instant…' : mode === 'signin' ? 'Se connecter' : mode === 'advisor' ? 'Envoyer ma candidature' : 'Créer mon compte'}
              </button>
            </form>

            {isDemo && (
              <div className="mt-6 rounded-2xl border border-dashed border-cuivre-300 bg-cuivre-100/40 p-4">
                <p className="text-sm font-medium text-mauve-700">Mode démo : connexion rapide</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((a) => (
                    <button key={a.email} disabled={busy} onClick={() => demoLogin(a.email)} className="btn-ghost btn-sm">{a.label}</button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-mauve-400">Mot de passe des comptes démo : « demo ».</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
