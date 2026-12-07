import { Body, Controller, Get, HttpCode, Post, Query, Req, Res } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { CookieOptions, Request, Response } from "express";
import { Public, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { AuthService } from "./auth.service";
import { LIMITE_STRICTE, SessionOuverte, contexte, cookieDeSession } from "./auth.utils";

/** L'espace membres ajoute ?espace=membres ; le back-office n'envoie rien (comportement d'origine). */
const ESPACE = { name: "espace", required: false, enum: ["membres"], description: "« membres » pour l'espace membres (cookie de session distinct)." };
import { ChangerMotDePasseDto, ConnexionDto, MotDePasseOublieDto, ReinitialiserMotDePasseDto, RenvoyerCodeDto, VerifierCodeDto } from "./dto/auth.dto";

@ApiTags("Authentification")
@Controller("auth")
export class AuthController {
    constructor(
        private readonly auth: AuthService,
        private readonly config: ConfigService,
    ) {}

    /**
     * Administrateur général : renvoie { etape: "CODE_REQUIS", challengeId, emailMasque, expireDans }.
     * Autres rôles et membres : renvoie { etape: "CONNECTE", accessToken, user } et pose le cookie de session.
     */
    @ApiOperation({
        summary: "Connexion (étape 1)",
        description:
            "Email + mot de passe. Administrateur général : envoie un code à 6 chiffres par email et renvoie un challengeId. Autres rôles du personnel et membres : renvoie directement accessToken et pose le cookie de rafraîchissement (?espace=membres : cookie de l'espace membres).",
    })
    @ApiQuery(ESPACE)
    @Public()
    @Throttle(LIMITE_STRICTE)
    @Post("login")
    @HttpCode(200)
    async connexion(@Body() dto: ConnexionDto, @Req() req: Request, @Res({ passthrough: true }) res: Response, @Query("espace") espace?: string) {
        const resultat = await this.auth.connexion(dto.email, dto.motDePasse, contexte(req), espace === "membres");
        if (resultat.etape === "CODE_REQUIS") return resultat;
        return {
            etape: "CONNECTE" as const,
            ...this.poserSession(res, resultat.session),
        };
    }

    @ApiOperation({
        summary: "Vérifier le code email (étape 2)",
        description: "challengeId + code reçu par email (valable 10 min, 5 essais). Renvoie accessToken et pose le cookie caph_refresh.",
    })
    @Public()
    @Throttle(LIMITE_STRICTE)
    @Post("verify-code")
    @HttpCode(200)
    async verifierCode(@Body() dto: VerifierCodeDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const session = await this.auth.verifierCode(dto.challengeId, dto.code, contexte(req));
        return { etape: "CONNECTE" as const, ...this.poserSession(res, session) };
    }

    @ApiOperation({
        summary: "Renvoyer le code email",
        description: "Possible 60 s après le précédent envoi, 5 codes maximum par 15 minutes.",
    })
    @Public()
    @Throttle(LIMITE_STRICTE)
    @Post("resend-code")
    @HttpCode(200)
    renvoyerCode(@Body() dto: RenvoyerCodeDto, @Req() req: Request) {
        return this.auth.renvoyerCode(dto.challengeId, contexte(req));
    }

    @ApiOperation({
        summary: "Rafraîchir le jeton d'accès",
        description: "Utilise le cookie httpOnly caph_refresh (caph_refresh_membres avec ?espace=membres), renvoie un nouvel accessToken et fait tourner le cookie.",
    })
    @ApiQuery(ESPACE)
    @Public()
    @Post("refresh")
    @HttpCode(200)
    async rafraichir(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Query("espace") espace?: string) {
        const cookie = cookieDeSession(espace);
        try {
            const session = await this.auth.rafraichir(req.cookies?.[cookie], contexte(req));
            return this.poserSession(res, session);
        } catch (erreur) {
            res.clearCookie(cookie, this.optionsCookie());
            throw erreur;
        }
    }

    @ApiOperation({
        summary: "Déconnexion",
        description: "Révoque la session et efface le cookie de rafraîchissement.",
    })
    @ApiQuery(ESPACE)
    @Post("logout")
    @HttpCode(204)
    async deconnexion(
        @UtilisateurCourant() user: UtilisateurConnecte,
        @Req() req: Request,
        @Res({ passthrough: true }) res: Response,
        @Query("espace") espace?: string,
    ) {
        const cookie = cookieDeSession(espace);
        await this.auth.deconnexion(req.cookies?.[cookie], user.id, user.nomComplet);
        res.clearCookie(cookie, this.optionsCookie());
    }

    @ApiBearerAuth()
    @ApiOperation({
        summary: "Utilisateur connecté",
        description: "Profil, rôle, rôles effectifs et organisation de l'utilisateur.",
    })
    @Get("me")
    moi(@UtilisateurCourant() user: UtilisateurConnecte) {
        return this.auth.moi(user.id);
    }

    @ApiOperation({
        summary: "Mot de passe oublié",
        description: "Envoie un lien de réinitialisation par email (réponse identique que le compte existe ou non).",
    })
    @Public()
    @Throttle(LIMITE_STRICTE)
    @Post("forgot-password")
    @HttpCode(200)
    async motDePasseOublie(@Body() dto: MotDePasseOublieDto) {
        await this.auth.motDePasseOublie(dto.email);
        return {
            message: "Si un compte existe pour cette adresse, un e-mail de réinitialisation a été envoyé.",
        };
    }

    @ApiOperation({
        summary: "Réinitialiser le mot de passe",
        description: "Jeton reçu par email (ou invitation) + nouveau mot de passe. Révoque les autres sessions.",
    })
    @Public()
    @Throttle(LIMITE_STRICTE)
    @Post("reset-password")
    @HttpCode(200)
    async reinitialiser(@Body() dto: ReinitialiserMotDePasseDto) {
        await this.auth.reinitialiserMotDePasse(dto.token, dto.nouveauMotDePasse);
        return {
            message: "Votre mot de passe a été modifié. Vous pouvez vous connecter.",
        };
    }

    @ApiBearerAuth()
    @ApiOperation({
        summary: "Changer son mot de passe",
        description: "Mot de passe actuel + nouveau mot de passe.",
    })
    @Post("change-password")
    @HttpCode(200)
    async changerMotDePasse(@UtilisateurCourant() user: UtilisateurConnecte, @Body() dto: ChangerMotDePasseDto) {
        await this.auth.changerMotDePasse(user.id, dto.motDePasseActuel, dto.nouveauMotDePasse);
        return { message: "Mot de passe modifié." };
    }

    /** Le nom du cookie dépend de l'espace du compte : back-office (caph_refresh) ou espace membres (caph_refresh_membres). */
    private poserSession(res: Response, session: SessionOuverte) {
        res.cookie(cookieDeSession(session.user.espace), session.refreshToken, {
            ...this.optionsCookie(),
            expires: session.refreshExpiresAt,
        });
        return { accessToken: session.accessToken, user: session.user };
    }

    private optionsCookie(): CookieOptions {
        return {
            httpOnly: true,
            secure: this.config.get("NODE_ENV") === "production",
            sameSite: "lax",
            path: "/api/auth",
        };
    }
}
