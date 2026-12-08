import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { InviterMembreDto, ModifierMembreDto, MonCompteDto, OrganisationMajDto, VisibiliteDto } from "./dto/member.dto";
import { MEMBRES } from "./member.constants";
import { MemberOrganizationService } from "./member-organization.service";

@ApiTags("Espace membres · Compte et OPH")
@ApiBearerAuth()
@Controller("member")
@Roles(...MEMBRES.tous)
export class MemberOrganizationController {
    constructor(private readonly service: MemberOrganizationService) {}

    @ApiOperation({ summary: "Tableau de bord", description: "Propositions par statut, rapports, communications non lues, agenda et opportunités." })
    @Get("dashboard")
    tableauDeBord(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.tableauDeBord(user);
    }

    @ApiOperation({ summary: "Mon compte" })
    @Get("account")
    compte(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.compte(user);
    }

    @ApiOperation({ summary: "Modifier mon compte", description: "Le mot de passe se change avec POST /auth/change-password." })
    @Patch("account")
    modifierCompte(@Body() dto: MonCompteDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.modifierCompte(dto, user);
    }

    @ApiOperation({ summary: "Mes cotisations" })
    @Roles(...MEMBRES.cotisations)
    @Get("contributions")
    cotisations(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.cotisations(user);
    }

    // ─── Mon OPH ───

    @ApiOperation({ summary: "Fiche de mon OPH" })
    @Roles(...MEMBRES.oph)
    @Get("organization")
    organisation(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.organisation(user);
    }

    @ApiOperation({ summary: "Modifier la fiche de mon OPH", description: "Dénomination et n° de récépissé restent gérés par la CAPH-CI." })
    @Roles(...MEMBRES.gestion)
    @Patch("organization")
    modifierOrganisation(@Body() dto: OrganisationMajDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.modifierOrganisation(dto, user);
    }

    @ApiOperation({ summary: "Coordonnées publiées dans l'annuaire" })
    @Roles(...MEMBRES.oph)
    @Get("organization/visibility")
    visibilite(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.visibilite(user);
    }

    @ApiOperation({ summary: "Choisir les coordonnées publiées dans l'annuaire" })
    @Roles(...MEMBRES.gestion)
    @Patch("organization/visibility")
    modifierVisibilite(@Body() dto: VisibiliteDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.modifierVisibilite(dto, user);
    }

    // ─── Équipe ───

    @ApiOperation({ summary: "Comptes de mon OPH" })
    @Roles(...MEMBRES.oph)
    @Get("organization/members")
    equipe(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.equipe(user);
    }

    @ApiOperation({ summary: "Inviter un Secrétaire général ou un Trésorier", description: "La personne reçoit un e-mail pour choisir son mot de passe." })
    @Roles(...MEMBRES.gestion)
    @Post("organization/members")
    inviter(@Body() dto: InviterMembreDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.inviter(dto, user);
    }

    @ApiOperation({ summary: "Modifier le rôle ou les coordonnées d'un compte de l'équipe" })
    @Roles(...MEMBRES.gestion)
    @Patch("organization/members/:userId")
    modifierMembre(@Param("userId", ParseIntPipe) id: number, @Body() dto: ModifierMembreDto, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.modifierMembre(id, dto, user);
    }

    @ApiOperation({ summary: "Retirer un compte de l'équipe", description: "Le compte est suspendu ; ses propositions restent dans l'historique." })
    @Roles(...MEMBRES.gestion)
    @Delete("organization/members/:userId")
    @HttpCode(HttpStatus.NO_CONTENT)
    retirerMembre(@Param("userId", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.retirerMembre(id, user);
    }

    @ApiOperation({ summary: "Renvoyer l'invitation" })
    @Roles(...MEMBRES.gestion)
    @Post("organization/members/:userId/resend-invitation")
    @HttpCode(HttpStatus.NO_CONTENT)
    renvoyerInvitation(@Param("userId", ParseIntPipe) id: number, @UtilisateurCourant() user: UtilisateurConnecte) {
        return this.service.renvoyerInvitation(id, user);
    }
}
