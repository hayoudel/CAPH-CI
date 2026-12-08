import { Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Query, Res } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { CommunicationsMembreQueryDto } from "./dto/member.dto";
import { MEMBRES } from "./member.constants";
import { MemberCommunicationsService } from "./member-communications.service";

@ApiTags("Espace membres · Communications")
@ApiBearerAuth()
@Controller("member/communications")
@Roles(...MEMBRES.tous)
export class MemberCommunicationsController {
    constructor(private readonly service: MemberCommunicationsService) {}

    @ApiOperation({ summary: "Mes communications", description: "nonLues=true : uniquement les non lues." })
    @Get()
    liste(@Query() q: CommunicationsMembreQueryDto, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.liste(q, u);
    }

    @ApiOperation({ summary: "Nombre de communications non lues (pastille de la navigation)" })
    @Get("unread-count")
    nonLues(@UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.nonLues(u);
    }

    @ApiOperation({ summary: "Lire une communication", description: "Elle est alors marquée comme lue." })
    @Get(":id")
    detail(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.detail(id, u);
    }

    @ApiOperation({ summary: "Marquer comme lue" })
    @Post(":id/read")
    @HttpCode(HttpStatus.OK)
    lue(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte) {
        return this.service.marquerLue(id, u);
    }

    @ApiOperation({ summary: "Télécharger la pièce jointe" })
    @Get(":id/attachment")
    pieceJointe(@Param("id", ParseIntPipe) id: number, @UtilisateurCourant() u: UtilisateurConnecte, @Res() res: Response) {
        return this.service.pieceJointe(id, u, res);
    }
}
