import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import type { References } from '../api/types';

/** Listes de référence de la CAPH-CI (catégories, types, régions…), mises en cache une heure. */
export function useReferences() {
  return useQuery({ queryKey: ['references'], queryFn: () => api<References>('/public/references', { auth: false }), staleTime: 3_600_000 });
}

/** Options d'un <SelectField> pour une liste de référence. */
export function useOptions(liste: string) {
  const refs = useReferences();
  return (refs.data?.[liste] ?? []).map((o) => ({ value: String(o.id), label: o.libelle }));
}

export function useDomaines() {
  const refs = useReferences();
  return (refs.data?.DOMAINE_INTERVENTION ?? []).map((d) => ({ value: String(d.id), label: d.titre }));
}
