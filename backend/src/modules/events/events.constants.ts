import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    type: SEL.option,
    delegation: SEL.delegation,
    adherent: SEL.adherent,
    soumisPar: SEL.personne,
    validePar: SEL.personne,
    _count: { select: { inscriptions: true } },
} satisfies Prisma.EvenementInclude;
