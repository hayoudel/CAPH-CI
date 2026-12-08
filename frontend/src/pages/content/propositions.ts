import type { QueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';

/** Types de propositions de l'OPH (routes /member/proposals/:type). */
export type TypeProposition = 'news' | 'projects' | 'opportunities' | 'events' | 'documents';
export const cheminProposition = (type: TypeProposition, id?: number) => `/member/proposals/${type}${id ? `/${id}` : ''}`;

export type Intent = 'draft' | 'submit';

/** Crée ou modifie une proposition, puis la soumet si demandé. Renvoie l'élément à jour. */
export async function enregistrerProposition<T extends { id: number }>(type: TypeProposition, body: object, intent: Intent, id?: number): Promise<T> {
  let element = await api<T>(cheminProposition(type, id), { method: id ? 'PATCH' : 'POST', body });
  if (intent === 'submit') element = await api<T>(`${cheminProposition(type, element.id)}/submit`, { method: 'POST' });
  return element;
}

export function rafraichir(qc: QueryClient, ...cles: string[]) {
  for (const k of [...cles, 'dashboard']) void qc.invalidateQueries({ queryKey: [k] });
}

export const FLASHES = {
  submit: { title: 'Proposition envoyée à la CAPH-CI', text: 'Elle sera publiée après validation. Vous verrez la décision ici.' },
  draft: { title: 'Brouillon enregistré', text: 'Rien n’a été envoyé à la CAPH-CI. Complétez-le puis soumettez-le quand il est prêt.' },
} as const;

/** Retire les champs vides (l'API refuse une chaîne vide pour un identifiant ou une date). */
export function nettoyer(o: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]).filter(([, v]) => v !== '' && v !== undefined));
}
