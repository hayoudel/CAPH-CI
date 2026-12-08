import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    domaine: SEL.domaine,
    region: SEL.option,
    publicCible: SEL.option,
    adherent: SEL.adherent,
    partenaires: { include: { partenaire: { select: { id: true, nom: true, sigle: true, logoUrl: true } } } },
    soumisPar: SEL.personne,
    validePar: SEL.personne,
} satisfies Prisma.ProjetInclude;
