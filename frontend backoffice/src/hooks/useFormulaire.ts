import { useCallback, useState } from "react";
import { apiError } from "@/lib/api";

/** État d'un formulaire + erreurs par champ renvoyées par l'API. */
export function useFormulaire<T extends Record<string, unknown>>(initial: T) {
    const [valeurs, setValeurs] = useState<T>(initial);
    const [erreurs, setErreurs] = useState<Record<string, string>>({});
    const [erreurGlobale, setErreurGlobale] = useState("");

    const set = useCallback(<K extends keyof T>(cle: K, valeur: T[K]) => {
        setValeurs((v) => ({ ...v, [cle]: valeur }));
        setErreurs((e) => (e[cle as string] ? { ...e, [cle as string]: "" } : e));
    }, []);

    const reset = useCallback((v: T) => {
        setValeurs(v);
        setErreurs({});
        setErreurGlobale("");
    }, []);

    /** Exécute l'envoi ; en cas d'erreur de validation, place les messages sous les champs. */
    const soumettre = useCallback(async (envoi: () => Promise<unknown>, verifications?: () => Record<string, string>) => {
        setErreurGlobale("");
        const locales = Object.fromEntries(Object.entries(verifications?.() ?? {}).filter(([, m]) => m));
        if (Object.keys(locales).length) {
            setErreurs(locales);
            setErreurGlobale("Le formulaire n'a pas été enregistré : complétez ou corrigez les champs signalés en rouge.");
            return false;
        }
        try {
            await envoi();
            return true;
        } catch (e) {
            const err = apiError(e);
            if (err.champs) setErreurs(err.champs);
            setErreurGlobale(err.message);
            return false;
        }
    }, []);

    return { valeurs, set, reset, erreurs, setErreurs, erreurGlobale, soumettre };
}
