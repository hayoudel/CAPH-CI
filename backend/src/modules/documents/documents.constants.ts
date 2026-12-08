import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    categorie: SEL.option,
    projet: { select: { id: true, titre: true } },
    delegation: SEL.delegation,
    auteur: SEL.personne,
} satisfies Prisma.DocumentInclude;
