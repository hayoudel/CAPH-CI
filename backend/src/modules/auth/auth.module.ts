import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { RolesGuard } from "./guards/roles.guard";
import { InvitationsService } from "./invitations.service";

@Module({
    imports: [
        JwtModule.registerAsync({
            global: true,
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                secret: config.getOrThrow<string>("JWT_ACCESS_SECRET"),
                signOptions: { expiresIn: config.get("JWT_ACCESS_EXPIRES_IN") ?? "15m" },
            }),
        }),
    ],
    controllers: [AuthController],
    providers: [
        AuthService,
        InvitationsService,
        // Ordre : authentification puis rôles, sur toutes les routes de l'API.
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
    ],
    exports: [AuthService, InvitationsService],
})
export class AuthModule {}
