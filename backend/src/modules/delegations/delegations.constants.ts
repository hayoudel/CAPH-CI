import { Prisma } from "@prisma/client";
import { SEL } from "../../common/utils/content.helpers";

export const INCLUDE = {
    region: SEL.option,
    oph: { select: { id: true, denomination: true, sigle: true } },
} satisfies Prisma.DelegationInclude;
