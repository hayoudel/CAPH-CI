import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, apiError, clean } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import type { Paginated } from "@/types";

/** Liste paginée : GET path?params → { items, meta } */
export const useListe = <T,>(path: string, params: Record<string, unknown> = {}, enabled = true) =>
    useQuery({
        queryKey: [path, clean(params)],
        queryFn: async () => (await api.get<Paginated<T>>(path, { params: clean(params) })).data,
        placeholderData: keepPreviousData,
        enabled,
    });

/** Donnée simple : GET path */
export const useDonnee = <T,>(path: string | null, params: Record<string, unknown> = {}) =>
    useQuery({
        queryKey: [path, clean(params)],
        queryFn: async () => (await api.get<T>(path!, { params: clean(params) })).data,
        enabled: !!path,
    });

type Requete = { method: "post" | "patch" | "put" | "delete"; path: string; data?: unknown };

/**
 * Action d'écriture : notification de succès seulement si l'API a confirmé,
 * puis rafraîchissement des données concernées (par préfixe de chemin).
 */
export const useAction = (invalider: string[] = []) => {
    const qc = useQueryClient();
    const toast = useToast();
    return useMutation({
        mutationFn: async ({ method, path, data }: Requete & { succes?: string; silencieux?: boolean }) => (await api.request({ method, url: path, data })).data,
        onSuccess: (_r, v) => {
            for (const prefixe of invalider) qc.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && (q.queryKey[0] as string).startsWith(prefixe) });
            qc.invalidateQueries({ queryKey: ["/admin/dashboard"] as QueryKey });
            // Rafraîchir les notifications/badges (formulaires + OPH)
            qc.invalidateQueries({ predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[0] === "notifications" });
            if (v.succes) toast.success(v.succes);
        },
        onError: (e, v) => {
            const err = apiError(e);
            if (!v.silencieux && !err.champs) toast.error("Action impossible", err.message);
        },
    });
};
