import { TypeAdherent } from "@prisma/client";

/** Pièces demandées avec le formulaire d'adhésion (affichées par le site public ; à ajuster selon le règlement de la CAPH-CI). */
export const PIECES_ADHESION: Record<TypeAdherent, { libelle: string; obligatoire: boolean }[]> = {
    PERSONNE_MORALE: [
        { libelle: "Statuts de l'association", obligatoire: false },
        { libelle: "Règlement intérieur", obligatoire: false },
        { libelle: "Récépissé de déclaration", obligatoire: false },
        { libelle: "Procès-verbal de l'assemblée générale constitutive", obligatoire: false },
        { libelle: "Liste des membres du bureau", obligatoire: false },
    ],
    PERSONNE_PHYSIQUE: [
        { libelle: "Pièce d'identité", obligatoire: true },
        { libelle: "Photo d'identité", obligatoire: false },
        { libelle: "Justificatif de situation (certificat médical, attestation…)", obligatoire: false },
    ],
};

export const PIECES_MAX = 10;
