import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    categorie: SEL.option,
    domaine: SEL.domaine,
    adherent: SEL.adherent,
    delegation: SEL.delegation,
    projet: { select: { id: true, titre: true } },
    soumisPar: SEL.personne,
    valideePar: SEL.personne,
} satisfies Prisma.ActualiteInclude;
