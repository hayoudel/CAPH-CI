import { Prisma, Role, TypeRapport } from "@prisma/client";
import { rolesEffectifs } from "../../common/constants/roles";
import { SEL } from "../../common/utils/content.helpers";

const { REPRESENTANT_HABILITE, SECRETAIRE_GENERAL, TRESORIER, ADHERENT_PERSONNE_PHYSIQUE } = Role;

/**
 * Droits de l'espace membres (SOURCE UNIQUE).
 * Le Représentant habilité hérite des droits du Secrétaire général et du Trésorier (voir rolesEffectifs),
 * il n'a donc pas besoin d'être listé là où ces rôles le sont.
 */
export const MEMBRES = {
    /** Tous les comptes de l'espace membres. */
    tous: [REPRESENTANT_HABILITE, SECRETAIRE_GENERAL, TRESORIER, ADHERENT_PERSONNE_PHYSIQUE],
    /** Comptes rattachés à une OPH (personne morale). */
    oph: [SECRETAIRE_GENERAL, TRESORIER],
    /** Profil de l'OPH, visibilité dans l'annuaire et comptes de l'équipe. */
    gestion: [REPRESENTANT_HABILITE],
    /** Actualités et événements proposés. */
    redaction: [SECRETAIRE_GENERAL],
    /** Projets, opportunités et documents proposés. */
    propositions: [REPRESENTANT_HABILITE],
    /** Rapports : d'activité (Secrétaire général), financiers (Trésorier). */
    rapports: [SECRETAIRE_GENERAL, TRESORIER],
    /** Cotisations de l'adhérent. */
    cotisations: [TRESORIER, ADHERENT_PERSONNE_PHYSIQUE],
} satisfies Record<string, Role[]>;

/** Rôles que le Représentant habilité peut attribuer aux comptes de son équipe. */
export const ROLES_EQUIPE = [SECRETAIRE_GENERAL, TRESORIER] as const;
export type RoleEquipe = (typeof ROLES_EQUIPE)[number];

export const aLeDroit = (role: Role, autorises: Role[]) => rolesEffectifs(role).some((r) => autorises.includes(r));

/** Types de rapport qu'un rôle peut déposer et consulter. */
export function typesRapport(role: Role): TypeRapport[] {
    const effectifs = rolesEffectifs(role);
    return [
        ...(effectifs.includes(SECRETAIRE_GENERAL) ? [TypeRapport.ACTIVITE] : []),
        ...(effectifs.includes(TRESORIER) ? [TypeRapport.FINANCIER] : []),
    ];
}

// ─── Propositions des OPH ───

export const TYPES_PROPOSITION = ["news", "projects", "opportunities", "events", "documents"] as const;
export type TypeProposition = (typeof TYPES_PROPOSITION)[number];

/** Seules les actualités et les projets acceptent des pièces jointes. */
export const AVEC_PIECES = ["news", "projects"] as const satisfies readonly TypeProposition[];
export type TypeAvecPieces = (typeof AVEC_PIECES)[number];

export const LIBELLES_PROPOSITION: Record<TypeProposition, { module: string; article: string }> = {
    news: { module: "Actualités", article: "l'actualité" },
    projects: { module: "Projets & Programmes", article: "le projet" },
    opportunities: { module: "Opportunités", article: "l'opportunité" },
    events: { module: "Agenda", article: "l'événement" },
    documents: { module: "Documents & Ressources", article: "le document" },
};

/** Qui peut rédiger chaque type de proposition. */
export const DROITS_PROPOSITION: Record<TypeProposition, Role[]> = {
    news: MEMBRES.redaction,
    events: MEMBRES.redaction,
    projects: MEMBRES.propositions,
    opportunities: MEMBRES.propositions,
    documents: MEMBRES.propositions,
};

/** Une proposition peut être soumise ou supprimée tant qu'elle n'est pas soumise, ou après un refus. */
export const STATUTS_MODIFIABLES = ["BROUILLON", "REFUSEE"] as const;

/**
 * Une proposition reste toujours modifiable par l'OPH, quel que soit son état :
 * - validée : elle repasse en brouillon (retirée du site) jusqu'à la validation de la nouvelle version ;
 * - en attente : elle reste en examen, la CAPH-CI voit la version à jour.
 */
export const STATUTS_EDITABLES = ["BROUILLON", "REFUSEE", "VALIDEE", "EN_ATTENTE"] as const;

/** Pièce jointe renvoyée au front : jamais le chemin du fichier sur le serveur. */
export const SELECT_PIECE = { id: true, nomFichier: true, mimeType: true, taille: true, createdAt: true } satisfies Prisma.PieceJointeSelect;

const VALIDATION = { soumisPar: SEL.personne } as const;

export const INCLUDE_PROPOSITION = {
    news: { ...VALIDATION, categorie: SEL.option, domaine: SEL.domaine, valideePar: SEL.personne, piecesJointes: { select: SELECT_PIECE } },
    projects: {
        ...VALIDATION,
        domaine: SEL.domaine,
        region: SEL.option,
        publicCible: SEL.option,
        validePar: SEL.personne,
        piecesJointes: { select: SELECT_PIECE },
    },
    opportunities: { ...VALIDATION, type: SEL.option, secteur: SEL.option, region: SEL.option, valideePar: SEL.personne },
    events: { ...VALIDATION, type: SEL.option, delegation: SEL.delegation, validePar: SEL.personne },
    documents: { ...VALIDATION, categorie: SEL.option, validePar: SEL.personne },
} as const;

// ─── Contenus publiés consultés par les membres ───

export const INCLUDE_OPPORTUNITE = { type: SEL.option, secteur: SEL.option, region: SEL.option, adherent: SEL.adherent } satisfies Prisma.OpportuniteInclude;
export const INCLUDE_EVENEMENT = { type: SEL.option, delegation: SEL.delegation, adherent: SEL.adherent } satisfies Prisma.EvenementInclude;

/** Document vu par un membre : sans le chemin du fichier (téléchargement par une route protégée). */
export const SELECT_DOCUMENT = {
    id: true,
    titre: true,
    description: true,
    visibilite: true,
    nomFichier: true,
    mimeType: true,
    taille: true,
    annee: true,
    createdAt: true,
    updatedAt: true,
    categorie: SEL.option,
    adherent: SEL.adherent,
} satisfies Prisma.DocumentSelect;

// ─── Équipe de l'OPH ───

export const SELECT_MEMBRE_EQUIPE = {
    id: true,
    nom: true,
    prenoms: true,
    email: true,
    telephone: true,
    fonction: true,
    role: true,
    statut: true,
    derniereConnexion: true,
    createdAt: true,
} satisfies Prisma.UserSelect;

export const SELECT_RAPPORT = {
    id: true,
    type: true,
    titre: true,
    periode: true,
    description: true,
    nomFichier: true,
    mimeType: true,
    taille: true,
    statut: true,
    commentaire: true,
    traiteLe: true,
    createdAt: true,
    updatedAt: true,
    soumisPar: SEL.personne,
    traitePar: SEL.personne,
    piecesJointes: { select: SELECT_PIECE },
} satisfies Prisma.RapportSelect;

/** Un rapport reste modifiable à tout moment : une modification le renvoie à l'état « Soumis » pour une nouvelle lecture. */
export const STATUTS_RAPPORT_MODIFIABLES = ["SOUMIS", "A_COMPLETER", "EN_LECTURE", "VALIDE"] as const;
