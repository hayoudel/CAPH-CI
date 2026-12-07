import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import nodemailer, { Transporter } from "nodemailer";
import { ContenuMail, LOGO_CID, gabaritHtml, gabaritTexte } from "./templates/mail.template";

export interface MessageMail {
    to: string;
    subject: string;
    contenu: ContenuMail;
}

/** Logo léger (240 px) joint aux e-mails et affiché en ligne (cid) : visible même sans accès à Internet au site. */
export const LOGO = resolve(process.cwd(), "assets", "caph-ci-logo-email.png");

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private readonly transporter: Transporter | null;
    private readonly from: string;
    private readonly logo = existsSync(LOGO);

    constructor(private readonly config: ConfigService) {
        this.from = config.get<string>("MAIL_FROM") ?? "CAPH-CI <no-reply@caphci.org>";
        const host = config.get<string>("SMTP_HOST");

        if (host) {
            this.transporter = nodemailer.createTransport({
                // Une connexion SMTP réutilisée pour tous les envois (évite connexion + TLS + authentification à chaque e-mail).
                pool: true,
                maxConnections: 3,
                host,
                port: Number(config.get("SMTP_PORT") ?? 587),
                secure: config.get("SMTP_SECURE") === "true",
                auth: config.get("SMTP_USER")
                    ? { user: config.get<string>("SMTP_USER"), pass: config.get<string>("SMTP_PASSWORD") }
                    : undefined,
            });
        } else {
            if (config.get("NODE_ENV") === "production") {
                throw new Error("SMTP_HOST est obligatoire en production.");
            }
            this.transporter = null;
            this.logger.warn("SMTP non configuré : les e-mails seront affichés dans la console (développement).");
        }
        if (!this.logo) this.logger.warn(`Logo des e-mails introuvable (${LOGO}) : le nom CAPH-CI sera affiché à la place.`);
    }

    async envoyer({ to, subject, contenu }: MessageMail): Promise<void> {
        const text = gabaritTexte(contenu);
        if (!this.transporter) {
            this.logger.log(`\n── E-mail (dev) ──\nÀ : ${to}\nObjet : ${subject}\n\n${text}\n──────────────────`);
            return;
        }
        try {
            await this.transporter.sendMail({
                from: this.from,
                to,
                subject,
                text,
                html: gabaritHtml(contenu, this.logo),
                attachments: this.logo ? [{ filename: "caph-ci.png", path: LOGO, cid: LOGO_CID }] : [],
            });
        } catch (erreur) {
            // Trace la cause exacte (mot de passe SMTP refusé, adresse invalide…) avant de remonter l'erreur.
            this.logger.error(`Échec d'envoi à ${to} (« ${subject} ») : ${(erreur as Error).message}`);
            throw erreur;
        }
    }

    /** Notification après une action déjà enregistrée : un échec d'envoi est tracé mais n'annule pas l'action. */
    async notifier(message: MessageMail): Promise<boolean> {
        try {
            await this.envoyer(message);
            return true;
        } catch {
            return false;
        }
    }
}
