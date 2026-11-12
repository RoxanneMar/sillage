import { Menu, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { backend, isDemo } from '../lib/backend';
import type { DemoBackend } from '../lib/backend/demo';
import Logo from './Logo';

function navCls({ isActive }: { isActive: boolean }) {
  return `rounded-full px-4 py-2 text-[15px] transition ${isActive ? 'bg-sable-100 text-brun-800' : 'text-brun-600 hover:text-brun-800'}`;
}

export default function Layout() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const signOut = async () => {
    await backend.signOut();
    navigate('/');
  };

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const isAdvisor = profile && (profile.role === 'advisor' || profile.role === 'admin');
  const links = (
    <>
      <NavLink to="/recherche" className={navCls}>Rechercher</NavLink>
      {isAdvisor ? (
        <NavLink to="/conseillere" className={navCls}>Mon espace</NavLink>
      ) : (
        <NavLink to="/conseilleres" className={navCls}>Conseillères</NavLink>
      )}
      {profile?.role === 'admin' && <NavLink to="/admin" className={navCls}>Administration</NavLink>}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 border-b border-sable-200/60 bg-creme/85 backdrop-blur-md">
        <div className="container-s flex h-16 items-center justify-between">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
            {links}
            {profile ? (
              <button onClick={signOut} className="ml-2 text-sm text-brun-500 underline-offset-4 hover:underline">Se déconnecter</button>
            ) : (
              <Link to="/connexion" className="btn-ghost btn-sm ml-2">Connexion conseillère</Link>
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
              <button onClick={signOut} className="px-4 py-2 text-left text-brun-500">Se déconnecter</button>
            ) : (
              <Link to="/connexion" className="btn-ghost mt-2">Connexion conseillère</Link>
            )}
          </nav>
        )}
      </header>

      {isDemo && (
        <div className="border-b border-ambre-300/40 bg-ambre-300/15 text-[13px] text-brun-600">
          <div className="container-s flex flex-wrap items-center justify-between gap-2 py-2">
            <span>
              <strong className="font-medium">Mode démo</strong> : données fictives stockées dans votre navigateur, IA simulée localement.
            </span>
            <button
              className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
              onClick={() => {
                (backend as DemoBackend).reset();
                window.location.reload();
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

      <footer className="mt-24 border-t border-sable-200/70 bg-creme-200/60">
        <div className="container-s grid gap-8 py-12 md:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-brun-500">
              Retrouver l'équivalent d'un parfum disparu, grâce à la mémoire des conseillères en parfumerie.
            </p>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-brun-700">Sillage</p>
            <ul className="space-y-2 text-brun-500">
              <li><Link to="/recherche" className="hover:text-brun-800">Retrouver un parfum</Link></li>
              <li><Link to="/conseilleres" className="hover:text-brun-800">Devenir contributrice</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-brun-700">Informations</p>
            <ul className="space-y-2 text-brun-500">
              <li><Link to="/mentions-legales" className="hover:text-brun-800">Mentions légales</Link></li>
              <li>Contact : <span className="select-all text-brun-600">contact@sillage.example</span></li>
            </ul>
          </div>
        </div>
        <div className="container-s border-t border-sable-200/70 py-5 text-xs text-brun-400">
          © {new Date().getFullYear()} Sillage. Les marques citées appartiennent à leurs propriétaires respectifs.
        </div>
      </footer>
    </div>
  );
}
