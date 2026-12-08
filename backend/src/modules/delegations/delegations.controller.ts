import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { DelegationsService } from "./delegations.service";
import { DelegationDto, DelegationMajDto, DelegationQueryDto } from "./dto/delegations.dto";

@ApiTags("Admin · Délégations")
@ApiBearerAuth()
@Controller("admin/delegations")
@Roles(...LIRE.delegations)
export class DelegationsController {
    constructor(private readonly service: DelegationsService) {}
    @ApiOperation({
        summary: "Liste des délégations",
        description: "Paginée, avec région, responsable et nombre d'OPH.",
    })
    @Get()
    liste(@Query() q: DelegationQueryDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.liste(q, u);
    }
    @ApiOperation({
        summary: "Délégations (liste de choix)",
        description: "id + nom, pour les formulaires.",
    })
    @Roles(...ROLES_PERSONNEL)
    @Get("options")
    options() {
        return this.service.options();
    }
    @ApiOperation({ summary: "Détail d'une délégation" })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.detail(id, u);
    }
    @ApiOperation({ summary: "Créer une délégation" })
    @Roles(Role.DIRECTION)
    @Post()
    creer(@Body() dto: DelegationDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier une délégation" })
    @Roles(...ECRIRE.delegations)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: DelegationMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
}
