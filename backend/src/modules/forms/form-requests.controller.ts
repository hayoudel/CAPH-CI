import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ECRIRE, LIRE } from "../../common/constants/permissions";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { InscriptionMajDto, InscriptionQueryDto, TraitementDto, TraitementQueryDto } from "./dto/form-requests.dto";
import { FormRequestsService } from "./form-requests.service";

@ApiTags("Admin · Formulaires")
@ApiBearerAuth()
@Controller("admin/forms")
export class FormRequestsController {
    constructor(private readonly service: FormRequestsService) {}

    @ApiOperation({
        summary: "Compteurs des formulaires",
        description: "Nombre de demandes nouvelles par type (adhésion, partenariat, inscription…).",
    })
    @Roles(...new Set([...LIRE.adhesions, ...LIRE.partenariats, ...LIRE.inscriptions]))
    @Get("counters")
    compteurs() {
        return this.service.compteurs();
    }

    @ApiOperation({ summary: "Demandes de partenariat" })
    @Roles(...LIRE.partenariats)
    @Get("partnerships")
    partenariats(@Query() q: TraitementQueryDto) {
        return this.service.partenariats(q);
    }

    @ApiOperation({ summary: "Détail d'une demande de partenariat" })
    @Roles(...LIRE.partenariats)
    @Get("partnerships/:id")
    partenariat(@Param("id", ParseIntPipe) id: number) {
        return this.service.partenariat(id);
    }

    @ApiOperation({
        summary: "Traiter une demande de partenariat",
        description: "Changer le statut et ajouter une note interne.",
    })
    @Roles(...ECRIRE.partenariats)
    @Patch("partnerships/:id")
    traiterPartenariat(@Param("id", ParseIntPipe) id: number, @Body() dto: TraitementDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.traiterPartenariat(id, dto, u);
    }

    @ApiOperation({ summary: "Inscriptions aux événements et formations" })
    @Roles(...LIRE.inscriptions)
    @Get("registrations")
    inscriptions(@Query() q: InscriptionQueryDto) {
        return this.service.inscriptions(q);
    }

    @ApiOperation({
        summary: "Traiter une inscription",
        description: "Confirmer, mettre en liste d'attente ou annuler.",
    })
    @Roles(...ECRIRE.inscriptions)
    @Patch("registrations/:id")
    traiterInscription(@Param("id", ParseIntPipe) id: number, @Body() dto: InscriptionMajDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.traiterInscription(id, dto, u);
    }
}
