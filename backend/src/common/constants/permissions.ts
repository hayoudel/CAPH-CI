import { Prisma, Role } from "@prisma/client";
import { ROLES_PERSONNEL } from "./roles";

/**
 * Matrice des droits du back-office : SOURCE UNIQUE.
 * - Utilisée par les gardes des contrôleurs (@Roles(...LIRE.x) / @Roles(...ECRIRE.x)).
 * - Envoyée au front dans /auth/me (permissions, validations) pour afficher menus, onglets et boutons.
 * L'Administrateur général a tous les droits (héritage) et n'apparaît pas dans la matrice.
 */
export const MODULES_ADMIN = [
    "tableau",
    "oph",
    "actualites",
    "projets",
    "opportunites",
    "agenda",
    "delegations",
    "annuaire",
    "partenaires",
    "documents",
    "mediatheque",
    "indicateurs",
    "domaines",
    "cabinet",
    "adhesions",
    "partenariats",
    "inscriptions",
    "communications",
    "rapports",
    "utilisateurs",
    "journal",
    "parametres",
] as const;
export type ModuleAdmin = (typeof MODULES_ADMIN)[number];
export type Niveau = "lecture" | "ecriture";

const { DIRECTION, COMMUNICATION, PROJETS, CABINET_DE_CONSEIL, GESTIONNAIRE_DES_ADHESIONS, GESTIONNAIRE_DES_OPPORTUNITES, RESPONSABLE_DE_DELEGATION } = Role;
const L = "lecture" as const;
const E = "ecriture" as const;

const MATRICE: Record<ModuleAdmin, Partial<Record<Role, Niveau>>> = {
    tableau: Object.fromEntries(ROLES_PERSONNEL.map((r) => [r, L])),
    // Espace OPH : chaque rôle n'y voit que les onglets des soumissions qu'il valide (VALIDATIONS ci-dessous)
    oph: {
        [DIRECTION]: L,
        [COMMUNICATION]: L,
        [PROJETS]: L,
        [GESTIONNAIRE_DES_ADHESIONS]: L,
        [GESTIONNAIRE_DES_OPPORTUNITES]: L,
        [RESPONSABLE_DE_DELEGATION]: L,
    },

    // Espace CAPH-CI
    actualites: { [DIRECTION]: E, [COMMUNICATION]: E },
    projets: { [DIRECTION]: E, [PROJETS]: E },
    opportunites: { [DIRECTION]: E, [GESTIONNAIRE_DES_OPPORTUNITES]: E },
    agenda: { [DIRECTION]: E, [COMMUNICATION]: E, [PROJETS]: L, [CABINET_DE_CONSEIL]: L, [RESPONSABLE_DE_DELEGATION]: L },
    // Le Responsable de délégation ne voit et ne modifie que SA délégation (contrôle dans le service)
    delegations: { [DIRECTION]: E, [GESTIONNAIRE_DES_ADHESIONS]: L, [RESPONSABLE_DE_DELEGATION]: E },
    annuaire: { [DIRECTION]: L, [GESTIONNAIRE_DES_ADHESIONS]: L, [RESPONSABLE_DE_DELEGATION]: L },
    partenaires: { [DIRECTION]: E, [COMMUNICATION]: E, [PROJETS]: L },
    documents: { [DIRECTION]: E, [COMMUNICATION]: E, [PROJETS]: E, [CABINET_DE_CONSEIL]: E },
    mediatheque: { [DIRECTION]: E, [COMMUNICATION]: E },
    indicateurs: { [DIRECTION]: E, [COMMUNICATION]: E, [PROJETS]: L },
    // Écriture réservée à l'Administrateur général (contrôle existant de admin/domains)
    domaines: { [DIRECTION]: L, [COMMUNICATION]: L, [PROJETS]: L },
    cabinet: { [DIRECTION]: E, [CABINET_DE_CONSEIL]: E, [COMMUNICATION]: L },

    // Espace Formulaire
    adhesions: { [GESTIONNAIRE_DES_ADHESIONS]: E },
    partenariats: { [DIRECTION]: E, [COMMUNICATION]: E },
    inscriptions: { [DIRECTION]: E, [COMMUNICATION]: E, [CABINET_DE_CONSEIL]: E },

    // Espace membres
    communications: { [DIRECTION]: E, [COMMUNICATION]: E },
    // Le Responsable de délégation ne traite que les rapports des OPH de SA délégation (contrôle dans le service)
    rapports: { [DIRECTION]: E, [RESPONSABLE_DE_DELEGATION]: E },

    // Administration
    utilisateurs: {},
    journal: { [DIRECTION]: L },
    parametres: {},
};

/** Soumissions des OPH : qui peut les consulter et les valider, par module. */
export const MODULES_SOUMISSION = ["news", "projects", "opportunities", "events", "documents"] as const;
export type ModuleSoumission = (typeof MODULES_SOUMISSION)[number];
export const VALIDATIONS: Record<ModuleSoumission, Role[]> = {
    news: [DIRECTION, COMMUNICATION],
    projects: [DIRECTION, PROJETS],
    opportunities: [DIRECTION, GESTIONNAIRE_DES_OPPORTUNITES],
    events: [DIRECTION, COMMUNICATION],
    documents: [DIRECTION, COMMUNICATION],
};

const avecAdmin = (roles: Role[]) => [Role.ADMINISTRATEUR_GENERAL, ...roles];
const roles = (m: ModuleAdmin, niveau?: Niveau) =>
    avecAdmin((Object.entries(MATRICE[m]) as [Role, Niveau][]).filter(([, n]) => !niveau || n === niveau).map(([r]) => r));

/** Rôles autorisés à consulter un module. */
export const LIRE = Object.fromEntries(MODULES_ADMIN.map((m) => [m, roles(m)])) as Record<ModuleAdmin, Role[]>;
/** Rôles autorisés à créer, modifier, publier ou supprimer dans un module. */
export const ECRIRE = Object.fromEntries(MODULES_ADMIN.map((m) => [m, roles(m, E)])) as Record<ModuleAdmin, Role[]>;

/** Droits d'un rôle, module par module (null = module masqué). */
export function permissionsDe(role: Role): Record<ModuleAdmin, Niveau | null> {
    return Object.fromEntries(MODULES_ADMIN.map((m) => [m, role === Role.ADMINISTRATEUR_GENERAL ? E : (MATRICE[m][role] ?? null)])) as Record<
        ModuleAdmin,
        Niveau | null
    >;
}

/** Modules de soumissions OPH qu'un rôle peut consulter et valider. */
export function validationsDe(role: Role): ModuleSoumission[] {
    return MODULES_SOUMISSION.filter((m) => role === Role.ADMINISTRATEUR_GENERAL || VALIDATIONS[m].includes(role));
}

export const peutLire = (role: Role, m: ModuleAdmin) => permissionsDe(role)[m] !== null;
export const peutEcrire = (role: Role, m: ModuleAdmin) => permissionsDe(role)[m] === E;
export const peutValider = (role: Role, m: ModuleSoumission) => validationsDe(role).includes(m);

/** OPH visibles par le Responsable de délégation : celle à qui appartient sa délégation (sinon aucun filtre). */
export function filtreOphDelegation(user: { role: Role; delegationId: number | null }): Prisma.AdherentWhereInput {
    const imposee = delegationImposee(user);
    return imposee === undefined ? {} : { delegationsOph: { some: { id: imposee } } };
}

/** Délégation imposée au Responsable de délégation (undefined pour les autres rôles). */
export function delegationImposee(user: { role: Role; delegationId: number | null }): number | undefined {
    if (user.role !== RESPONSABLE_DE_DELEGATION) return undefined;
    return user.delegationId ?? -1; // sans rattachement : ne voit rien
}
