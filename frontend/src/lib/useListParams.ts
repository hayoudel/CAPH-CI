import { useSearchParams } from 'react-router-dom';

/**
 * Lit et modifie les filtres d'une liste dans l'adresse de la page (on peut donc la partager ou revenir en arrière).
 * `ns` : préfixe des paramètres, pour deux listes sur la même page (ex. « p_ » pour « Mes propositions »).
 */
export function useListParams(ns = '') {
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(ns + k) ?? '';
  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(ns + k, v); else next.delete(ns + k);
    if (k !== 'page') next.delete(ns + 'page');
    setParams(next);
  };
  const page = Number(params.get(ns + 'page') ?? 1) || 1;
  const reset = () => {
    const next = new URLSearchParams(params);
    for (const k of [...next.keys()]) if (k.startsWith(ns)) next.delete(k);
    setParams(next);
  };
  const has = (...keys: string[]) => keys.some((k) => params.get(ns + k));
  return { get, set, page, reset, has };
}
