import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, refreshSession, setAccessToken, setSessionExpiredHandler } from "@/lib/api";
import type { CurrentUser } from "@/types";

export type Defi = { challengeId: string; emailMasque: string; expireDans: number };
type ResultatConnexion = { etape: "CODE_REQUIS" } & Defi;

type AuthState = {
    user: CurrentUser | null;
    loading: boolean;
    /** Étape 1 : e-mail + mot de passe. Le personnel reçoit un code par e-mail. */
    connexion: (email: string, motDePasse: string) => Promise<ResultatConnexion | null>;
    /** Étape 2 : code à 6 chiffres. */
    verifierCode: (challengeId: string, code: string) => Promise<void>;
    renvoyerCode: (challengeId: string) => Promise<Defi>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export class EspaceMembresError extends Error {}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<CurrentUser | null>(null);
    const [loading, setLoading] = useState(true);
    const qc = useQueryClient();

    const ouvrir = useCallback(
        async (data: { accessToken: string; user: CurrentUser }) => {
            // Le back-office est réservé au personnel CAPH-CI ; les membres utilisent l'espace membres du site.
            if (data.user.espace !== "BACKOFFICE") {
                setAccessToken(data.accessToken);
                await api.post("/auth/logout").catch(() => undefined);
                setAccessToken(null);
                throw new EspaceMembresError("Ce compte est un compte membre. Connectez-vous depuis l'espace membres du site de la CAPH-CI.");
            }
            setAccessToken(data.accessToken);
            setUser(data.user);
        },
        [],
    );

    // Au chargement : reprise de session via le cookie de rafraîchissement
    useEffect(() => {
        setSessionExpiredHandler(() => {
            setAccessToken(null);
            setUser(null);
            qc.clear();
        });
        refreshSession()
            .then(async (token) => {
                if (!token) return;
                const me = (await api.get<CurrentUser>("/auth/me")).data;
                if (me.espace === "BACKOFFICE") setUser(me);
                else setAccessToken(null);
            })
            .catch(() => setAccessToken(null))
            .finally(() => setLoading(false));
    }, [qc]);

    const connexion = useCallback(
        async (email: string, motDePasse: string) => {
            const { data } = await api.post("/auth/login", { email, motDePasse });
            if (data.etape === "CODE_REQUIS") return data as ResultatConnexion;
            await ouvrir(data);
            return null;
        },
        [ouvrir],
    );

    const verifierCode = useCallback(
        async (challengeId: string, code: string) => {
            const { data } = await api.post("/auth/verify-code", { challengeId, code });
            await ouvrir(data);
        },
        [ouvrir],
    );

    const renvoyerCode = useCallback(async (challengeId: string) => (await api.post<Defi>("/auth/resend-code", { challengeId })).data, []);

    const logout = useCallback(async () => {
        try {
            await api.post("/auth/logout");
        } finally {
            setAccessToken(null);
            setUser(null);
            qc.clear();
        }
    }, [qc]);

    const refreshUser = useCallback(async () => {
        setUser((await api.get<CurrentUser>("/auth/me")).data);
    }, []);

    const value = useMemo(() => ({ user, loading, connexion, verifierCode, renvoyerCode, logout, refreshUser }), [user, loading, connexion, verifierCode, renvoyerCode, logout, refreshUser]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
    return ctx;
};
