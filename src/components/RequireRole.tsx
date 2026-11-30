import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../lib/types';

/** Protège une page : connexion obligatoire, et rôle si `roles` est précisé. */
export default function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="container-s py-24 text-center text-mauve-400">Chargement…</div>;
  if (!profile) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(profile.role)) {
    return (
      <div className="container-s py-24 text-center">
        <h1 className="text-3xl font-medium">Accès réservé</h1>
        <p className="mt-3 text-mauve-500">Cet espace n'est pas accessible avec votre compte.</p>
      </div>
    );
  }
  return <>{children}</>;
}
