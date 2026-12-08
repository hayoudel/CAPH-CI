import { Role } from "@prisma/client";

export const LIBELLES_ROLES: Record<Role, string> = {
    ADMINISTRATEUR_GENERAL: "Administrateur général",
    DIRECTION: "Direction",
    COMMUNICATION: "Communication",
    PROJETS: "Projets",
    CABINET_DE_CONSEIL: "Cabinet de Conseil",
    GESTIONNAIRE_DES_ADHESIONS: "Gestionnaire des adhésions",
    GESTIONNAIRE_DES_OPPORTUNITES: "Gestionnaire des opportunités",
    RESPONSABLE_DE_DELEGATION: "Responsable de délégation",
    REPRESENTANT_HABILITE: "Représentant habilité",
    SECRETAIRE_GENERAL: "Secrétaire général",
    TRESORIER: "Trésorier / responsable financier",
    ADHERENT_PERSONNE_PHYSIQUE: "Adhérent (personne physique)",
};

/** Personnel CAPH-CI : accès au back-office, connexion avec code par e-mail. */
export const ROLES_PERSONNEL: Role[] = [
    Role.ADMINISTRATEUR_GENERAL,
    Role.DIRECTION,
    Role.COMMUNICATION,
    Role.PROJETS,
    Role.CABINET_DE_CONSEIL,
    Role.GESTIONNAIRE_DES_ADHESIONS,
    Role.GESTIONNAIRE_DES_OPPORTUNITES,
    Role.RESPONSABLE_DE_DELEGATION,
];

/** Comptes de l'espace membres, toujours rattachés à un adhérent. */
export const ROLES_MEMBRES: Role[] = [
    Role.REPRESENTANT_HABILITE,
    Role.SECRETAIRE_GENERAL,
    Role.TRESORIER,
    Role.ADHERENT_PERSONNE_PHYSIQUE,
];

/**
 * Hiérarchie : un rôle obtient aussi les droits des rôles listés.
 * - L'Administrateur général a les droits de tout le personnel.
 * - Le Représentant habilité a les droits du Secrétaire général et du Trésorier.
 */
const HERITAGE: Partial<Record<Role, Role[]>> = {
    ADMINISTRATEUR_GENERAL: ROLES_PERSONNEL.filter((r) => r !== Role.ADMINISTRATEUR_GENERAL),
    REPRESENTANT_HABILITE: [Role.SECRETAIRE_GENERAL, Role.TRESORIER],
};

export function rolesEffectifs(role: Role): Role[] {
    return [role, ...(HERITAGE[role] ?? [])];
}

export function estPersonnel(role: Role): boolean {
    return ROLES_PERSONNEL.includes(role);
}

export function estMembre(role: Role): boolean {
    return ROLES_MEMBRES.includes(role);
}
