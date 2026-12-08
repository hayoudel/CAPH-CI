import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { CreerUtilisateurDto, ModifierUtilisateurDto, UtilisateurQueryDto } from "./dto/users.dto";
import { UsersService } from "./users.service";

@ApiTags("Admin · Utilisateurs & rôles")
@ApiBearerAuth()
@Controller("admin/users")
@Roles(Role.ADMINISTRATEUR_GENERAL)
export class UsersController {
    constructor(private readonly service: UsersService) {}
    @ApiOperation({
        summary: "Rôles disponibles",
        description: "Codes et libellés des rôles.",
    })
    @Get("roles")
    @Roles(...ROLES_PERSONNEL)
    roles() {
        return this.service.roles();
    }
    @ApiOperation({ summary: "Liste des utilisateurs" })
    @Get()
    liste(@Query() q: UtilisateurQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({
        summary: "Créer un utilisateur",
        description: "Envoie une invitation par email (lien valable 7 jours).",
    })
    @Post()
    creer(@Body() dto: CreerUtilisateurDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({
        summary: "Modifier un utilisateur",
        description: "Rôle, statut (actif / suspendu).",
    })
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: ModifierUtilisateurDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Renvoyer l'invitation" })
    @Post(":id/resend-invitation")
    @HttpCode(204)
    renvoyer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.renvoyerInvitation(id, u);
    }
}
