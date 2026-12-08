import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = { type: SEL.option, _count: { select: { projets: true } } } satisfies Prisma.PartenaireInclude;
