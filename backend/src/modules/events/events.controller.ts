import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { EvenementDto, EvenementMajDto, EvenementQueryDto } from "./dto/events.dto";
import { EventsService } from "./events.service";

@ApiTags("Admin · Agenda")
@ApiBearerAuth()
@Controller("admin/events")
@Roles(...LIRE.agenda)
export class EventsController {
    constructor(private readonly service: EventsService) {}

    @ApiOperation({ summary: "Liste des événements" })
    @Get()
    liste(@Query() q: EvenementQueryDto) {
        return this.service.liste(q);
    }
    @ApiOperation({
        summary: "Détail d'un événement",
        description: "Avec les inscriptions.",
    })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number) {
        return this.service.detail(id);
    }
    @ApiOperation({ summary: "Créer un événement" })
    @Roles(...ECRIRE.agenda)
    @Post()
    creer(@Body() dto: EvenementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.creer(dto, u);
    }
    @ApiOperation({ summary: "Modifier un événement" })
    @Roles(...ECRIRE.agenda)
    @Patch(":id")
    modifier(@Param("id", ParseIntPipe) id: number, @Body() dto: EvenementMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.modifier(id, dto, u);
    }
    @ApiOperation({ summary: "Supprimer un événement" })
    @Roles(...ECRIRE.agenda)
    @Delete(":id")
    @HttpCode(204)
    supprimer(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.supprimer(id, u);
    }
}
