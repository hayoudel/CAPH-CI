import { useMemo } from "react";
import { useDonnee } from "./useApi";
import type { Option } from "@/constants";
import type { AdherentRef, Domaine, ListeRef, ListeReferentiel } from "@/types";

/**
 * Options d'une liste pour un formulaire : seulement les valeurs actives,
 * plus la valeur historique du contenu édité si elle a été désactivée (signalée comme telle).
 */
export function useReferentiels() {
    const { data: listes, isLoading } = useDonnee<ListeRef[]>("/admin/references");
    const { data: domaines } = useDonnee<Domaine[]>("/admin/domains");

    return useMemo(() => {
        const par = (liste: ListeReferentiel) => listes?.find((l) => l.liste === liste)?.options ?? [];
        const pourSaisie = (liste: ListeReferentiel, actuelId?: number | null): Option[] =>
            par(liste)
                .filter((o) => o.actif || o.id === actuelId)
                .map((o) => ({ value: String(o.id), label: o.actif ? o.libelle : `${o.libelle} (valeur désactivée)` }));
        /** Pour les filtres : toutes les valeurs, y compris désactivées (pour retrouver les anciens contenus). */
        const pourFiltre = (liste: ListeReferentiel): Option[] =>
            par(liste).map((o) => ({ value: String(o.id), label: o.actif ? o.libelle : `${o.libelle} (désactivé)` }));
        const estInactif = (liste: ListeReferentiel, id?: number | null) => !!id && par(liste).some((o) => o.id === id && !o.actif);

        const domainesSaisie = (actuelId?: number | null): Option[] =>
            (domaines ?? []).filter((d) => d.actif || d.id === actuelId).map((d) => ({ value: String(d.id), label: d.actif ? d.titre : `${d.titre} (valeur désactivée)` }));
        const domainesFiltre: Option[] = (domaines ?? []).map((d) => ({ value: String(d.id), label: d.actif ? d.titre : `${d.titre} (désactivé)` }));
        const domaineInactif = (id?: number | null) => !!id && (domaines ?? []).some((d) => d.id === id && !d.actif);

        return { listes, isLoading, pourSaisie, pourFiltre, estInactif, domainesSaisie, domainesFiltre, domaineInactif };
    }, [listes, domaines, isLoading]);
}

/** Organisation : CAPH-CI ou une OPH adhérente. */
export function useOrganisations() {
    const { data } = useDonnee<AdherentRef[]>("/admin/oph/options");
    return useMemo(() => {
        const options: Option[] = [{ value: "", label: "CAPH-CI" }, ...(data ?? []).map((o) => ({ value: String(o.id), label: o.sigle ? `${o.denomination} (${o.sigle})` : (o.denomination ?? "—") }))];
        const filtre: Option[] = [{ value: "caph", label: "CAPH-CI" }, ...(data ?? []).map((o) => ({ value: String(o.id), label: o.sigle ?? o.denomination ?? "—" }))];
        return { options, filtre };
    }, [data]);
}

export const nomOrganisation = (a?: AdherentRef | null) => (a ? (a.sigle ?? a.denomination ?? "OPH") : "CAPH-CI");
