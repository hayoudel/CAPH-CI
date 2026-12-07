import { Prisma, Role } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const DESCRIPTIONS: Record<Role, string> = {
    ADMINISTRATEUR_GENERAL: "Tous les modules, utilisateurs, paramètres et référentiels. Connexion avec code par e-mail.",
    DIRECTION: "Supervision : tous les contenus CAPH-CI, délégations, partenariats, inscriptions, toutes les validations OPH, journal d'activité.",
    COMMUNICATION:
        "Actualités, agenda, médiathèque, partenaires, chiffres clés, documents, partenariats et inscriptions ; valide les actualités et événements des OPH.",
    PROJETS: "Projets & programmes et documents ; consulte agenda, partenaires et chiffres clés ; valide les projets des OPH.",
    CABINET_DE_CONSEIL: "Documents du Cabinet et inscriptions aux formations ; consulte l'agenda.",
    GESTIONNAIRE_DES_ADHESIONS: "Demandes d'adhésion (données sensibles) et décisions ; consulte les OPH, l'annuaire et les délégations.",
    GESTIONNAIRE_DES_OPPORTUNITES: "Opportunités ; valide les opportunités proposées par les OPH.",
    RESPONSABLE_DE_DELEGATION: "Sa délégation : met à jour sa fiche, consulte ses OPH, l'annuaire de sa délégation et l'agenda.",
    REPRESENTANT_HABILITE: "Espace membres : tout l'espace de son OPH, y compris le profil de l'organisation.",
    SECRETAIRE_GENERAL: "Espace membres : actualités proposées, rapports d'activité, communications.",
    TRESORIER: "Espace membres : cotisations et rapports financiers.",
    ADHERENT_PERSONNE_PHYSIQUE: "Espace membres : son profil, documents internes, opportunités réservées.",
};

export const SELECT = {
    id: true,
    nom: true,
    prenoms: true,
    email: true,
    telephone: true,
    fonction: true,
    role: true,
    statut: true,
    avatarUrl: true,
    derniereConnexion: true,
    createdAt: true,
    adherent: { select: { id: true, denomination: true, sigle: true, nom: true, prenoms: true, type: true } },
    delegation: SEL.delegation,
} satisfies Prisma.UserSelect;
