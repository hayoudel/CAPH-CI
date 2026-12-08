import { ListeReferentiel } from "@prisma/client";

export const LIBELLES_LISTES: Record<ListeReferentiel, { libelle: string; module: string }> = {
    REGION: { libelle: "Régions", module: "Général" },
    CATEGORIE_ACTUALITE: { libelle: "Catégories d'actualités", module: "Actualités" },
    TYPE_OPPORTUNITE: { libelle: "Types d'opportunités", module: "Opportunités" },
    SECTEUR: { libelle: "Secteurs", module: "Opportunités" },
    TYPE_EVENEMENT: { libelle: "Types d'événements", module: "Agenda" },
    TYPE_HANDICAP: { libelle: "Types de handicap", module: "Annuaire OPH" },
    TYPE_PARTENAIRE: { libelle: "Types de partenaires", module: "Partenaires" },
    CATEGORIE_DOCUMENT: { libelle: "Catégories de documents", module: "Documents" },
    PUBLIC_CIBLE: { libelle: "Publics cibles", module: "Projets & Programmes" },
};

export const SELECT_OPTION = { id: true, libelle: true, actif: true } as const;
