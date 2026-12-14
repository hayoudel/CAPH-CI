
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { api } from '../api';
import {
  onSessionChange,
  refreshSession,
  setAccessToken,
} from '../api/client';

import type { SessionUser, SessionResponse } from '../types';
import type { LoginValues } from '../schemas/forms';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface AuthValue {
  status: Status;
  user: SessionUser | null;
  login: (values: LoginValues, rememberMe?: boolean) => Promise<SessionUser>;
  logout: () => Promise<void>;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Redirection selon le profil de l'utilisateur. */
export const homePathFor = (user: SessionUser) =>
  user.organizationId ? '/espace' : '/admin';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);

  const apply = useCallback((session: SessionResponse | null) => {
    setUser(session?.user ?? null);
    setStatus(session ? 'authenticated' : 'anonymous');
  }, []);

  // Restauration automatique de la session.
  useEffect(() => {
    onSessionChange(apply);

    refreshSession().catch(() => {
      apply(null);
    });

    return () => onSessionChange(null);
  }, [apply]);

  // Connexion.
  const login = useCallback(
    async (values: LoginValues, rememberMe = false) => {
      const session = await api.login(values, rememberMe);

      setAccessToken(session.accessToken);
      apply(session);

      return session.user;
    },
    [apply],
  );

  // Déconnexion.
  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // On déconnecte quand même côté navigateur.
    }

    setAccessToken(null);
    apply(null);
  }, [apply]);

  // Vérification des permissions.
 const can = useCallback(
  (permission: string) => {
    return Array.isArray(user?.permissions)
      ? user.permissions.includes(permission)
      : false;
  },
  [user],
);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      login,
      logout,
      can,
    }),
    [status, user, login, logout, can],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  }

  return ctx;
}
