import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Role } from "@prisma/client";
import { IS_PUBLIC_KEY, RequeteAuthentifiee, UtilisateurConnecte } from "../../../common/decorators/auth.decorators";
import { PrismaService } from "../../../prisma/prisma.service";

export interface JwtPayload {
    sub: number;
    role: Role;
}

/** Guard global : toute route exige un jeton d'accès valide, sauf @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly jwt: JwtService,
        private readonly prisma: PrismaService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const estPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (estPublic) return true;

        const requete = context.switchToHttp().getRequest<RequeteAuthentifiee>();
        const [type, jeton] = requete.headers.authorization?.split(" ") ?? [];
        if (type !== "Bearer" || !jeton) throw new UnauthorizedException("Connexion requise.");

        let payload: JwtPayload;
        try {
            payload = await this.jwt.verifyAsync<JwtPayload>(jeton);
        } catch {
            throw new UnauthorizedException("Session expirée. Veuillez vous reconnecter.");
        }

        // Le compte est relu à chaque requête : une suspension ou un changement de rôle s'applique immédiatement.
        const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
        if (!user || user.statut !== "ACTIF") throw new UnauthorizedException("Compte inactif.");

        const connecte: UtilisateurConnecte = {
            id: user.id,
            email: user.email,
            role: user.role,
            adherentId: user.adherentId,
            delegationId: user.delegationId,
            nomComplet: `${user.prenoms} ${user.nom}`,
        };
        requete.user = connecte;
        return true;
    }
}
