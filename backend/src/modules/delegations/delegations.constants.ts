import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = { region: SEL.option, _count: { select: { adherents: true } } } satisfies Prisma.DelegationInclude;
