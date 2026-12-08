import { BadRequestException, Body, Controller, Get, Param, Put } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Role } from "@prisma/client";
import { isEmail, isURL } from "class-validator";
import { Roles, UtilisateurConnecte, UtilisateurCourant } from "../../common/decorators/auth.decorators";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { CLES_ORGANISATION, CLES_RESEAUX, CLES_ROUTAGE } from "./settings.constants";

@ApiTags("Admin · Paramètres")
@ApiBearerAuth()
@Controller("admin/settings")
@Roles(Role.ADMINISTRATEUR_GENERAL)
export class SettingsController {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly config: ConfigService,
    ) {}

    @ApiOperation({
        summary: "Tous les paramètres",
        description: "Organisation (informations du site, réseaux sociaux, logo) et routage des formulaires.",
    })
    @Get()
    async tout() {
        const lignes = await this.prisma.parametre.findMany();
        const valeurs = Object.fromEntries(lignes.map((l) => [l.cle, l.valeur]));
        const smtp = Boolean(this.config.get("SMTP_HOST"));
        return {
            organisation: valeurs.organisation ?? {},
            routage_formulaires: valeurs.routage_formulaires ?? {},
            // Informations sur l'état réel des fonctions : rien n'est simulé.
            securite: {
                codeConnexionPersonnel: true,
                dureeCodeMinutes: Number(this.config.get("TWO_FACTOR_CODE_MINUTES") ?? 10),
                tentativesMax: Number(this.config.get("TWO_FACTOR_MAX_TENTATIVES") ?? 5),
                dureeSessionJours: Number(this.config.get("REFRESH_TOKEN_DAYS") ?? 7),
            },
            notifications: { emailsConnectes: smtp },
            sauvegarde: {
                connectee: false,
                message: "Les sauvegardes se configurent chez l'hébergeur de la base de données (ex. Neon : historique et restauration).",
            },
        };
    }

    @ApiOperation({
        summary: "Enregistrer un paramètre",
        description: "Clé organisation ou routage_formulaires. Erreurs renvoyées champ par champ.",
    })
    @Put(":key")
    @Roles(Role.ADMINISTRATEUR_GENERAL)
    async modifier(@Param("key") cle: string, @Body() corps: Record<string, unknown>, @UtilisateurCourant() user: UtilisateurConnecte) {
        let valeur: Record<string, string>;
        if (cle === "routage_formulaires") {
            valeur = this.filtrer(corps, CLES_ROUTAGE);
            for (const [k, v] of Object.entries(valeur)) if (v && !isEmail(v)) throw new BadRequestException(`Adresse invalide pour « ${k} ».`);
        } else if (cle === "organisation") {
            valeur = this.filtrer(corps, CLES_ORGANISATION);
            const erreurs: { champ: string; messages: string[] }[] = [];
            if (!valeur.nom)
                erreurs.push({
                    champ: "nom",
                    messages: ["Le nom de l'organisation est obligatoire."],
                });
            if (valeur.email && !isEmail(valeur.email))
                erreurs.push({
                    champ: "email",
                    messages: ["Adresse e-mail invalide."],
                });
            for (const r of CLES_RESEAUX) {
                if (
                    valeur[r] &&
                    !isURL(valeur[r], {
                        require_protocol: true,
                        protocols: ["https", "http"],
                    })
                )
                    erreurs.push({ champ: r, messages: ["Lien invalide (https://…)."] });
            }
            if (valeur.logoUrl && !valeur.logoUrl.startsWith("/uploads/")) erreurs.push({ champ: "logoUrl", messages: ["Logo invalide."] });
            if (erreurs.length)
                throw new BadRequestException({
                    message: "Certaines informations sont invalides.",
                    erreurs,
                });
        } else {
            throw new BadRequestException("Paramètre inconnu.");
        }
        await this.prisma.parametre.upsert({
            where: { cle },
            update: { valeur },
            create: { cle, valeur },
        });
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: "Paramètres",
            action:
                cle === "routage_formulaires" ? "Modification des e-mails de destination des formulaires" : "Modification des informations de l'organisation",
        });
        return valeur;
    }

    private filtrer(corps: Record<string, unknown>, cles: string[]) {
        return Object.fromEntries(cles.map((k) => [k, typeof corps[k] === "string" ? (corps[k] as string).trim().slice(0, 300) : ""]));
    }
}
