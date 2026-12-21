import { useEffect, useState } from "react";

/** Délai d'attente après la dernière frappe avant de lancer une recherche (5 s). */
export const DELAI_RECHERCHE = 5000;

/** Renvoie `value` une fois qu'elle n'a plus changé pendant `delay` ms (chaque changement relance le compteur). */
export function useDebounce<T>(value: T, delay = DELAI_RECHERCHE) {
    const [v, setV] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setV(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return v;
}
