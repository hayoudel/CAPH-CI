import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { ROLES_PERSONNEL } from "../../common/constants/roles";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { PartenaireDto, PartenaireMajDto, PartenaireQueryDto } from "./dto/partners.dto";
import { PartnersService } from "./partners.service";

@ApiTags("Admin · Partenaires")
@ApiBearerAuth()
@Controller("admin/partners")
@Roles(...LIRE.partenaires)
export class PartnersController {
    constructor(private readonly service: PartnersService) {}
    @ApiOperation({ summary: "Liste des partenaires" })
    @Get()
    liste(@Query() q: PartenaireQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({ summary: "Partenaires (liste de choix)" })
    @Roles(...ROLES_PERSONNEL)
    @Get("options")
    options() {
        return this.service.options();
    }
    @ApiOperation({
        summary: "Détail d'un partenaire",
        description: "Avec les projets associés.",
    })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({ summary: "Créer un partenaire" })
    @Roles(...ECRIRE.partenaires)
    @Post()
    creer(@Body() dto: PartenaireDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({
        summary: "Modifier un partenaire",
        description: "Dont l'affichage sur la page d'accueil.",
    })
    @Roles(...ECRIRE.partenaires)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: PartenaireMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
}
