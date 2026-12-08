import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import { Role } from "@prisma/client";
import type { Request } from "express";

export const IS_PUBLIC_KEY = "estPublic";
export const ROLES_KEY = "roles";

/** Route accessible sans connexion (site public, connexion…). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Rôles autorisés. La hiérarchie des rôles est appliquée par le RolesGuard. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export interface UtilisateurConnecte {
    id: number;
    email: string;
    role: Role;
    adherentId: number | null;
    delegationId: number | null;
    nomComplet: string;
}

export type RequeteAuthentifiee = Request & { user: UtilisateurConnecte };

export const UtilisateurCourant = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext): UtilisateurConnecte =>
        ctx.switchToHttp().getRequest<RequeteAuthentifiee>().user,
);
