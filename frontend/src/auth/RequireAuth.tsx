import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Droit } from '../lib/droits';
import { Spinner } from '../ui/Spinner';
import { homePathFor, useAuth } from './AuthContext';

/** Barrière d'accès de l'espace membres (et, si `droit`, d'une rubrique). La vraie sécurité reste côté serveur. */
export function RequireAuth({ droit }: { droit?: Droit }) {
  const { status, user, can } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner fullPage label="Ouverture de votre session…" />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;
  if (droit && !can(droit)) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
