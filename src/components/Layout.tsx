import { Download, Menu, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { backend, isDemo } from '../lib/backend';
import type { DemoBackend } from '../lib/backend/demo';
import { getStatsChoice, setStatsChoice } from '../lib/consent';
import { canPromptInstall, isIos, isStandalone, onInstallAvailable, promptInstall } from '../lib/pwa';
import Logo, { Monogram, Volute } from './Logo';

function navCls({ isActive }: { isActive: boolean }) {
  return `rounded-full px-4 py-2 text-[15px] transition ${isActive ? 'bg-amande-200 text-mauve-800' : 'text-mauve-600 hover:text-mauve-800'}`;
}

export default function Layout() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const signOut = async () => {
    await backend.signOut();
    navigate('/');
  };

  const advisorArea = profile && (profile.role === 'advisor' || profile.advisor_status === 'pending');
  const links = (
    <>
      <NavLink to="/recherche" className={navCls}>Rechercher</NavLink>
      {profile ? (
        <>
          <NavLink to="/compte" className={navCls}>Mon compte</NavLink>
          {advisorArea && <NavLink to="/conseillere" className={navCls}>Espace conseillère</NavLink>}
          {profile.role === 'admin' && <NavLink to="/admin" className={navCls}>Admin</NavLink>}
        </>
      ) : (
        <NavLink to="/conseilleres" className={navCls}>Conseillères</NavLink>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 border-b border-amande-200/70 bg-lin/90 backdrop-blur-md">
        <div className="container-s flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
            {links}
            {profile ? (
              <button onClick={signOut} className="ml-2 text-sm text-mauve-500 underline-offset-4 hover:underline">Se déconnecter</button>
            ) : (
              <Link to="/connexion" className="btn-secondary btn-sm ml-2">Connexion</Link>
            )}
          </nav>
          <button className="rounded-full p-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={open}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <nav className="container-s flex animate-apparition flex-col gap-1 pb-5 md:hidden" aria-label="Navigation mobile">
            {links}
            {profile ? (
              <button onClick={signOut} className="px-4 py-2 text-left text-mauve-500">Se déconnecter</button>
            ) : (
              <Link to="/connexion" className="btn-secondary mt-2">Connexion</Link>
            )}
          </nav>
        )}
      </header>

      {isDemo && (
        <div className="border-b border-cuivre-300/40 bg-cuivre-100/50 text-[13px] text-mauve-600">
          <div className="container-s flex flex-wrap items-center justify-between gap-2 py-2">
            <span><strong className="font-medium">Mode démo</strong> : données fictives stockées dans votre navigateur, IA simulée localement.</span>
            <button
              className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
              onClick={() => {
                (backend as DemoBackend).reset();
                navigate('/');
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser la démo
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="relative mt-24 overflow-hidden bg-mauve-500 text-mauve-100">
        <Volute className="pointer-events-none absolute -right-10 top-4 h-40 w-80 text-mauve-300/40" />
        <div className="container-s relative grid gap-8 py-12 md:grid-cols-3">
          <div>
            <Logo variant="blanc" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-mauve-100/90">Retrouver les senteurs d'autrefois, grâce à la mémoire des conseillères en parfumerie.</p>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-white">Accord Perdu</p>
            <ul className="space-y-2">
              <li><Link to="/recherche" className="hover:text-white">Retrouver un parfum</Link></li>
              <li><Link to="/conseilleres" className="hover:text-white">Devenir contributrice</Link></li>
              <li><InstallLink /></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-white">Informations</p>
            <ul className="space-y-2">
              <li><Link to="/mentions-legales" className="hover:text-white">Mentions légales et conditions</Link></li>
              <li><Link to="/confidentialite" className="hover:text-white">Confidentialité et données</Link></li>
              <li>Contact : <span className="select-all text-white">contact@accordperdu.example</span></li>
            </ul>
          </div>
        </div>
        <div className="container-s relative border-t border-mauve-400/50 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] text-xs text-mauve-200">
          © {new Date().getFullYear()} Accord Perdu. Les marques citées appartiennent à leurs propriétaires respectifs.
        </div>
      </footer>

      <StatsNotice />
    </div>
  );
}

function InstallLink() {
  const [available, setAvailable] = useState(canPromptInstall());
  const [hint, setHint] = useState(false);
  useEffect(() => onInstallAvailable(() => setAvailable(true)), []);
  if (isStandalone()) return null;
  if (available)
    return (
      <button onClick={() => promptInstall().then(() => setAvailable(false))} className="inline-flex items-center gap-1.5 hover:text-white">
        <Download className="h-3.5 w-3.5" /> Installer l'application
      </button>
    );
  if (isIos())
    return (
      <>
        <button onClick={() => setHint((h) => !h)} className="inline-flex items-center gap-1.5 hover:text-white"><Download className="h-3.5 w-3.5" /> Installer l'application</button>
        {hint && <span className="mt-1 block text-xs text-mauve-200">Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ».</span>}
      </>
    );
  return null;
}

/** Information sur la mesure d'audience anonyme, avec possibilité de refuser (RGPD). */
function StatsNotice() {
  const [choice, setChoice] = useState(getStatsChoice());
  if (choice) return null;
  const decide = (v: 'accepted' | 'refused') => {
    setStatsChoice(v);
    setChoice(v);
  };
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]" role="region" aria-label="Mesure d'audience">
      <div className="mx-auto flex max-w-3xl animate-apparition flex-col gap-3 rounded-3xl bg-mauve-700 p-4 text-sm text-mauve-50 shadow-flotte sm:flex-row sm:items-center sm:p-5">
        <Monogram size={36} />
        <p className="flex-1">
          Nous comptons les recherches et les clics de façon <strong className="text-white">anonyme</strong> pour améliorer Accord Perdu. Aucun cookie publicitaire.{' '}
          <Link to="/confidentialite" className="underline">En savoir plus</Link>
        </p>
        <div className="flex gap-2">
          <button onClick={() => decide('refused')} className="btn btn-sm border border-mauve-300 text-mauve-50 hover:bg-mauve-600">Refuser</button>
          <button onClick={() => decide('accepted')} className="btn btn-sm bg-white text-mauve-800 hover:bg-amande-100">D'accord</button>
        </div>
      </div>
    </div>
  );
}
