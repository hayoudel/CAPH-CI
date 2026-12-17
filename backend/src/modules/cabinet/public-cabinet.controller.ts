import { Body, Controller, Get, Param, ParseIntPipe, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/auth.decorators";
import { LIMITE_STRICTE } from "../auth/auth.utils";
import { CabinetService } from "./cabinet.service";
import { DevisDto, InscriptionFormationDto } from "./dto/cabinet.dto";

/** Formulaires publics du Cabinet de conseil (la lecture est dans /public/consulting). */
@ApiTags("Public · Cabinet de conseil")
@Public()
@Controller("public/consulting")
export class PublicCabinetController {
    constructor(private readonly service: CabinetService) {}

    @ApiOperation({ summary: "Demander un devis", description: "Formulaire « Demander un devis » du site. Visible dans Espace CAPH-CI → Cabinet de conseil → Devis. Renvoie une référence." })
    @Throttle(LIMITE_STRICTE)
    @Post("quote-requests")
    async devis(@Body() dto: DevisDto) {
        const d = await this.service.creerDevis(dto);
        return { reference: d.reference, message: "Votre demande de devis a bien été envoyée.", createdAt: d.createdAt };
    }

    @ApiOperation({ summary: "Détail d'une formation publiée", description: "Avec le nombre de places restantes." })
    @Get("trainings/:id")
    formation(@Param("id", ParseIntPipe) id: number) {
        return this.service.formationPublique(id);
    }

    @ApiOperation({ summary: "S'inscrire à une formation", description: "Formation publiée avec inscriptions ouvertes et places disponibles. Visible dans Formulaire → Inscriptions." })
    @Throttle(LIMITE_STRICTE)
    @Post("trainings/:id/registrations")
    inscrire(@Param("id", ParseIntPipe) id: number, @Body() dto: InscriptionFormationDto) {
        return this.service.inscrire(id, dto);
    }
}
