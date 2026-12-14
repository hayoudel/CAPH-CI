import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

import { MODULES_SOUMISSION, type ModuleSoumission } from "../../common/constants/permissions";

export { MODULES_SOUMISSION, type ModuleSoumission };

export const LIBELLES: Record<ModuleSoumission, { module: string; article: string }> = {
    news: { module: "Actualités", article: "l'actualité" },
    projects: { module: "Projets & Programmes", article: "le projet" },
    opportunities: { module: "Opportunités", article: "l'opportunité" },
    events: { module: "Agenda", article: "l'événement" },
    documents: { module: "Documents & Ressources", article: "le document" },
};

/** Fiche OPH (personne morale) — lecture seule. Aucune donnée sensible de personne physique. */
export const SELECT_FICHE = {
    id: true,
    numeroAdherent: true,
    statut: true,
    membreHonoraire: true,
    dateAdhesion: true,
    denomination: true,
    sigle: true,
    logoUrl: true,
    siege: true,
    domaineZoneIntervention: true,
    numeroRecepisse: true,
    description: true,
    ville: true,
    telephone: true,
    email: true,
    representantNom: true,
    representantFonction: true,
    representantTelephone: true,
    representantEmail: true,
    publierTelephone: true,
    publierEmail: true,
    publierAdresse: true,
    region: SEL.option,
    delegationsOph: { select: { id: true, nom: true }, orderBy: { nom: "asc" } },
    typesHandicap: { select: { typeHandicap: SEL.option } },
} satisfies Prisma.AdherentSelect;
