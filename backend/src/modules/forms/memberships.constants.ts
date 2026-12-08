import { DemandeAdhesion, Prisma, StatutDemandeAdhesion } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const LIBELLES_STATUT_ADHESION: Record<StatutDemandeAdhesion, string> = {
    DEMANDE_RECUE: "Demande reçue",
    VERIFICATION: "Vérification",
    COMPLEMENT_DEMANDE: "Complément demandé",
    VALIDATION_EN_COURS: "Validation en cours",
    DECISION_COMMUNIQUEE: "Décision communiquée",
};

/** Résumé pour la liste : pas de données sensibles (naissance, handicap, aménagements, mineur). */
export const SELECT_LISTE = {
    id: true,
    numeroDossier: true,
    nature: true,
    typeDemandeur: true,
    membreHonoraire: true,
    statut: true,
    decision: true,
    denomination: true,
    nom: true,
    prenoms: true,
    telephone: true,
    email: true,
    createdAt: true,
    updatedAt: true,
    delegationSollicitee: SEL.delegation,
    traiteePar: SEL.personne,
} satisfies Prisma.DemandeAdhesionSelect;

export const nomDemandeur = (d: Pick<DemandeAdhesion, "typeDemandeur" | "denomination" | "nom" | "prenoms">) =>
    d.typeDemandeur === "PERSONNE_MORALE" ? (d.denomination ?? "—") : `${d.prenoms ?? ""} ${d.nom ?? ""}`.trim();
