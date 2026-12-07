import type { SessionUser } from '../api/types';

/**
 * Droits de l'espace membres : même matrice que l'API (backend/src/modules/member/member.constants.ts).
 * Le Représentant habilité a aussi les droits du Secrétaire général et du Trésorier.
 * L'affichage s'y conforme ; la vraie vérification reste faite par l'API.
 */
const REP = 'REPRESENTANT_HABILITE', SG = 'SECRETAIRE_GENERAL', TRES = 'TRESORIER', PP = 'ADHERENT_PERSONNE_PHYSIQUE';

export const DROITS = {
  /** Fiche de l'OPH, équipe, rapports : comptes rattachés à une OPH. */
  oph: [SG, TRES],
  /** Modifier la fiche de l'OPH, sa visibilité, gérer l'équipe. */
  gestion: [REP],
  /** Proposer des actualités et des événements. */
  redaction: [SG],
  /** Proposer des projets, des opportunités et des documents. */
  propositions: [REP],
  rapports: [SG, TRES],
  cotisations: [TRES, PP],
} as const;
export type Droit = keyof typeof DROITS;

export function rolesEffectifs(role: string): string[] {
  return role === REP ? [REP, SG, TRES] : [role];
}

export const peut = (user: SessionUser | null | undefined, droit: Droit) =>
  !!user && rolesEffectifs(user.role).some((r) => (DROITS[droit] as readonly string[]).includes(r));

/** Types de rapport qu'un rôle dépose et consulte. */
export function typesRapport(user: SessionUser | null | undefined): ('ACTIVITE' | 'FINANCIER')[] {
  if (!user) return [];
  const r = rolesEffectifs(user.role);
  return [...(r.includes(SG) ? (['ACTIVITE'] as const) : []), ...(r.includes(TRES) ? (['FINANCIER'] as const) : [])];
}
