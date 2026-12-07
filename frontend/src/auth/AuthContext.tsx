import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, ESPACE, onSessionChange, refreshSession, setAccessToken } from '../api/client';
import type { CodeRequis, LoginResponse, SessionResponse, SessionUser } from '../api/types';
import { peut, type Droit } from '../lib/droits';

type Status = 'loading' | 'authenticated' | 'anonymous';
interface AuthValue {
  status: Status;
  user: SessionUser | null;
  /** Étape 1 : e-mail et mot de passe. Renvoie le défi « code par e-mail » (comptes membres). */
  login: (email: string, motDePasse: string) => Promise<SessionUser | CodeRequis>;
  /** Étape 2 : code à 6 chiffres reçu par e-mail. */
  verifyCode: (challengeId: string, code: string) => Promise<SessionUser>;
  resendCode: (challengeId: string) => Promise<CodeRequis>;
  logout: () => Promise<void>;
  can: (droit: Droit) => boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

/** Cet espace est réservé aux comptes membres ; le personnel CAPH-CI utilise le back-office. */
export const homePathFor = (_user: SessionUser) => '/espace';
export const MESSAGE_PERSONNEL = 'Les comptes du personnel CAPH-CI se connectent au back-office. Cet espace est réservé aux membres.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);

  const apply = useCallback((s: SessionResponse | null) => {
    const membre = s && s.user.espace === 'MEMBRES' ? s : null;
    setUser(membre?.user ?? null);
    setStatus(membre ? 'authenticated' : 'anonymous');
  }, []);

  useEffect(() => {
    onSessionChange(apply);
    // Au chargement : le cookie de session (invisible pour le script) permet de rouvrir la session sans ressaisir le mot de passe.
    refreshSession().catch(() => apply(null));
    return () => onSessionChange(null);
  }, [apply]);

  const logout = useCallback(async () => {
    try { await api(`/auth/logout?${ESPACE}`, { method: 'POST' }); } catch { /* on déconnecte quand même côté navigateur */ }
    setAccessToken(null);
    apply(null);
  }, [apply]);

  /** Session ouverte : seuls les comptes de l'espace membres sont acceptés ici (l'API refuse déjà le personnel). */
  const ouvrir = useCallback(async (s: SessionResponse) => {
    if (s.user.espace !== 'MEMBRES') throw new ApiError(403, 'PERSONNEL', MESSAGE_PERSONNEL);
    setAccessToken(s.accessToken);
    apply(s);
    return s.user;
  }, [apply]);

  const login = useCallback(async (email: string, motDePasse: string) => {
    const r = await api<LoginResponse>(`/auth/login?${ESPACE}`, { method: 'POST', auth: false, body: { email, motDePasse } });
    return r.etape === 'CODE_REQUIS' ? r : ouvrir(r);
  }, [ouvrir]);

  const verifyCode = useCallback(async (challengeId: string, code: string) => {
    const r = await api<SessionResponse>('/auth/verify-code', { method: 'POST', auth: false, body: { challengeId, code } });
    return ouvrir(r);
  }, [ouvrir]);

  const resendCode = useCallback(
    (challengeId: string) => api<CodeRequis>('/auth/resend-code', { method: 'POST', auth: false, body: { challengeId } }),
    [],
  );

  const value = useMemo<AuthValue>(
    () => ({ status, user, login, verifyCode, resendCode, logout, can: (d) => peut(user, d) }),
    [status, user, login, verifyCode, resendCode, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
