// Client HTTP : jeton d'accès en mémoire + cookie httpOnly de rafraîchissement (posé par l'API)
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { FichierEnvoye } from "@/types";

export const API_URL = import.meta.env.VITE_API_URL ?? "/api";
export const FILES_URL = import.meta.env.VITE_FILES_URL ?? "";

let accessToken: string | null = null;
export const setAccessToken = (t: string | null) => {
    accessToken = t;
};

export const api = axios.create({ baseURL: API_URL, withCredentials: true });

api.interceptors.request.use((config) => {
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    return config;
});

// Un seul rafraîchissement à la fois, partagé par les requêtes en échec
let refreshing: Promise<string | null> | null = null;
let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: () => void) => {
    onSessionExpired = fn;
};

export const refreshSession = async () => {
    if (!refreshing) {
        refreshing = axios
            .post(`${API_URL}/auth/refresh`, {}, { withCredentials: true })
            .then((r) => {
                setAccessToken(r.data.accessToken);
                return r.data.accessToken as string;
            })
            .catch(() => null)
            .finally(() => {
                refreshing = null;
            });
    }
    return refreshing;
};

api.interceptors.response.use(
    (r) => r,
    async (error: AxiosError) => {
        const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
        if (error.response?.status === 401 && original && !original._retry && !original.url?.includes("/auth/")) {
            original._retry = true;
            const token = await refreshSession();
            if (token) {
                original.headers.Authorization = `Bearer ${token}`;
                return api(original);
            }
            onSessionExpired?.();
        }
        return Promise.reject(error);
    },
);

export type ApiErrorShape = { message: string; champs?: Record<string, string>; status?: number };

/** Erreur de l'API → message lisible + erreurs par champ (validation). */
export const apiError = (e: unknown): ApiErrorShape => {
    if (axios.isAxiosError(e)) {
        if (!e.response) return { message: "Impossible de joindre le serveur. Vérifiez votre connexion internet." };
        const data = e.response.data as { message?: string | string[]; erreurs?: { champ: string; messages: string[] }[] } | undefined;
        const champs = data?.erreurs ? Object.fromEntries(data.erreurs.map((x) => [x.champ, x.messages[0]])) : undefined;
        const message = Array.isArray(data?.message) ? data.message[0] : data?.message;
        if (e.response.status === 403) return { message: message ?? "Votre rôle ne permet pas cette action.", status: 403 };
        return { message: message ?? "Une erreur est survenue.", champs, status: e.response.status };
    }
    return { message: (e as Error)?.message ?? "Une erreur est survenue." };
};

export const fileUrl = (url?: string | null) => (!url ? "" : url.startsWith("http") ? url : `${FILES_URL}${url}`);

/** Téléchargement authentifié (documents privés, export CSV). */
/** Récupère un fichier privé (blob authentifié). */
export const fetchBlob = async (path: string, params?: Record<string, unknown>) => {
    const res = await api.get(path, { params, responseType: "blob" });
    const nom = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(res.headers["content-disposition"] ?? "")?.[1];
    return { blob: res.data as Blob, nom: nom ? decodeURIComponent(nom) : undefined, mime: (res.data as Blob).type || String(res.headers["content-type"] ?? "") };
};

/** Téléchargement authentifié (documents privés, export CSV). */
export const downloadFile = async (path: string, params: Record<string, unknown> | undefined, filename?: string) => {
    const { blob, nom } = await fetchBlob(path, params);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename ?? nom ?? "fichier";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const uploadFile = async (file: File, { prive = false, onProgress }: { prive?: boolean; onProgress?: (pct: number) => void } = {}) => {
    const fd = new FormData();
    fd.append("fichier", file);
    const res = await api.post<FichierEnvoye>("/admin/uploads", fd, {
        params: { prive },
        onUploadProgress: (e) => onProgress?.(Math.round(((e.loaded ?? 0) / (e.total ?? 1)) * 100)),
    });
    return res.data;
};

export const clean = (p: Record<string, unknown> = {}) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined && v !== null));
