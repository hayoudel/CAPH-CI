import { Prisma } from "@prisma/client";

// Champs exposés publiquement : jamais d'auteur, de validateur, de note interne ni de donnée personnelle.
const OPTION = { select: { id: true, libelle: true } } as const;
const DOMAINE = {
    select: { id: true, slug: true, titre: true, icone: true },
} as const;
const ORGANISATION = {
    select: { id: true, denomination: true, sigle: true, logoUrl: true },
} as const;

export const PUB = {
    option: OPTION,
    domaine: DOMAINE,
    organisation: ORGANISATION,

    actualiteCarte: {
        id: true,
        slug: true,
        titre: true,
        resume: true,
        imageUrl: true,
        texteAlternatif: true,
        datePublication: true,
        datePlanifiee: true,
        misEnAvant: true,
        categorie: OPTION,
        domaine: DOMAINE,
        adherent: ORGANISATION,
        delegation: { select: { id: true, nom: true } },
    } satisfies Prisma.ActualiteSelect,

    projetCarte: {
        id: true,
        slug: true,
        titre: true,
        resume: true,
        imageUrl: true,
        zone: true,
        dateDebut: true,
        dateFin: true,
        statut: true,
        misEnAvant: true,
        beneficiaires: true,
        domaine: DOMAINE,
        region: OPTION,
        publicCible: OPTION,
        adherent: ORGANISATION,
        partenaires: {
            select: {
                role: true,
                partenaire: {
                    select: { id: true, nom: true, sigle: true, logoUrl: true },
                },
            },
        },
    } satisfies Prisma.ProjetSelect,

    opportuniteCarte: {
        id: true,
        slug: true,
        titre: true,
        organisme: true,
        dateLimite: true,
        datePublication: true,
        type: OPTION,
        secteur: OPTION,
        region: OPTION,
        adherent: ORGANISATION,
    } satisfies Prisma.OpportuniteSelect,

    evenement: {
        id: true,
        slug: true,
        titre: true,
        dateDebut: true,
        dateFin: true,
        journeeEntiere: true,
        lieu: true,
        contact: true,
        description: true,
        imageUrl: true,
        inscriptionOuverte: true,
        placesMax: true,
        type: OPTION,
        delegation: { select: { id: true, nom: true } },
        adherent: ORGANISATION,
        _count: { select: { inscriptions: true } },
    } satisfies Prisma.EvenementSelect,

    delegation: {
        id: true,
        nom: true,
        commune: true,
        responsableNom: true,
        telephone: true,
        email: true,
        adresse: true,
        latitude: true,
        longitude: true,
        description: true,
        statut: true,
        region: OPTION,
    } satisfies Prisma.DelegationSelect,

    document: {
        id: true,
        titre: true,
        description: true,
        annee: true,
        nomFichier: true,
        mimeType: true,
        taille: true,
        telechargements: true,
        updatedAt: true,
        categorie: OPTION,
    } satisfies Prisma.DocumentSelect,

    media: {
        id: true,
        type: true,
        titre: true,
        url: true,
        miniatureUrl: true,
        texteAlternatif: true,
        legende: true,
        sousTitresUrl: true,
        duree: true,
    } satisfies Prisma.MediaSelect,
};

/** Fiche OPH publique : seules les coordonnées que l'OPH a choisi de publier. */
export const SELECT_OPH = {
    id: true,
    denomination: true,
    sigle: true,
    logoUrl: true,
    ville: true,
    siege: true,
    telephone: true,
    email: true,
    description: true,
    domaineZoneIntervention: true,
    membreHonoraire: true,
    dateAdhesion: true,
    publierTelephone: true,
    publierEmail: true,
    publierAdresse: true,
    region: OPTION,
    delegationsOph: { select: { id: true, nom: true }, orderBy: { nom: "asc" } },
    typesHandicap: { select: { typeHandicap: OPTION } },
} satisfies Prisma.AdherentSelect;

type OphBrute = Prisma.AdherentGetPayload<{ select: typeof SELECT_OPH }>;

export function ophPublique(o: OphBrute) {
    const { publierTelephone, publierEmail, publierAdresse, telephone, email, siege, typesHandicap, ...reste } = o;
    return {
        ...reste,
        typesHandicap: typesHandicap.map((t) => t.typeHandicap),
        telephone: publierTelephone ? telephone : null,
        email: publierEmail ? email : null,
        adresse: publierAdresse ? siege : null,
    };
}
