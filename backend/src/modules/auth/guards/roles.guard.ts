import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Role } from "@prisma/client";
import { rolesEffectifs } from "../../../common/constants/roles";
import { ROLES_KEY, RequeteAuthentifiee } from "../../../common/decorators/auth.decorators";

/** Vérifie @Roles(...) en tenant compte de la hiérarchie (rolesEffectifs). */
@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const rolesRequis = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!rolesRequis?.length) return true;

        const { user } = context.switchToHttp().getRequest<RequeteAuthentifiee>();
        if (!user) throw new UnauthorizedException("Connexion requise.");

        const autorise = rolesEffectifs(user.role).some((r) => rolesRequis.includes(r));
        if (!autorise) throw new ForbiddenException("Vous n'avez pas les droits pour cette action.");
        return true;
    }
}
