import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    type: SEL.option,
    secteur: SEL.option,
    region: SEL.option,
    adherent: SEL.adherent,
    soumisPar: SEL.personne,
    valideePar: SEL.personne,
} satisfies Prisma.OpportuniteInclude;
