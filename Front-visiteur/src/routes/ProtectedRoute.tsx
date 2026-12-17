
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { pagePatterns } from './paths';

export default function ProtectedRoute() {
  const { user, status } = useAuth();
  const location = useLocation();

  // Attendre la vérification de la session.
  if (status === 'loading') {
    return null;
  }

  // Rediriger les visiteurs non connectés vers la connexion.
  if (!user) {
    return (
      <Navigate
        to={pagePatterns.connexion}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
