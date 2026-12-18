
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

import type {
  SessionUser,
  SessionResponse,
  ApiLoginUser,
} from '../types';
import type { LoginValues } from '../schemas/forms';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface AuthValue {
  status: Status;
  user: SessionUser | null;
  login: (values: LoginValues) => Promise<SessionUser>;
  logout: () => Promise<void>;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Convertit l'utilisateur du backend au format attendu par le frontend. */
const mapLoginUser = (user: ApiLoginUser): SessionUser => ({
  id: String(user.id),
  email: user.email,
  firstName: user.prenoms,
  lastName: user.nom,
  permissions: user.permissions ?? [],
  roleCodes: user.role ? [user.role] : [],
  organizationId:
    user.adherentId !== null ? String(user.adherentId) : null,
  organizationName: null,
  organizationRole: user.role
    ? {
        code: user.role,
        label: user.roleLibelle,
      }
    : null,
  delegationIds:
    user.delegationId !== null ? [String(user.delegationId)] : [],
  isGlobalScope: false,
  espace: user.espace,
});

/** Redirection selon l'espace de l'utilisateur. */
export const homePathFor = (user: SessionUser) =>
  user.espace === 'MEMBRES' ? '/espace' : '/connexion';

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
    async (values: LoginValues) => {
      const response = await api.login(values);

      const session: SessionResponse = {
        accessToken: response.accessToken,
        user: mapLoginUser(response.user),
      };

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
