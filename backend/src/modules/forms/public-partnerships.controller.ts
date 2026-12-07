import { Body, Controller, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators/auth.decorators";
import { LIMITE_STRICTE } from "../auth/auth.utils";
import { DemandePartenariatPubliqueDto } from "./dto/public-partnerships.dto";
import { PublicPartnershipsService } from "./public-partnerships.service";

@ApiTags("Public · Partenariat")
@Public()
@Controller("public/partnership-requests")
export class PublicPartnershipsController {
    constructor(private readonly service: PublicPartnershipsService) {}

    @ApiOperation({
        summary: "Envoyer une demande de partenariat",
        description:
            "Formulaire « Devenir partenaire » du site. Enregistre la demande (Formulaire → Partenariats du back-office), " +
            "envoie un accusé de réception au demandeur et prévient le service « Partenariat » de Paramètres → Notifications. Renvoie une référence.",
    })
    @Throttle(LIMITE_STRICTE)
    @Post()
    envoyer(@Body() dto: DemandePartenariatPubliqueDto) {
        return this.service.envoyer(dto);
    }
}
