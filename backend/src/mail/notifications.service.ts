import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Role } from "@prisma/client";
import { urlEspaceMembres } from "../common/utils/urls";
import { PrismaService } from "../prisma/prisma.service";
import { MailService } from "./mail.service";
import { ContenuMail } from "./templates/mail.template";

/** Adresses de destination réglées dans le back-office : Paramètres → Notifications (« routage_formulaires »). */
export type CleRoutage = "contact" | "adhesion" | "espace_oph" | "partenariat" | "don" | "formation" | "devis" | "support";

export interface Destinataire {
    email: string;
    prenoms?: string | null;
}

/**
 * Notifications par e-mail (même gabarit que le reste de l'API).
 * - Personnel : vers l'adresse du service concerné (Paramètres → Notifications), plus d'éventuels comptes précis.
 * - Membres : vers leurs comptes.
 * Les envois partent en arrière-plan : l'action qui les déclenche répond sans attendre le serveur SMTP.
 * Un échec d'envoi est tracé par MailService et n'annule jamais cette action.
 */
@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly mail: MailService,
        private readonly config: ConfigService,
    ) {}

    /** Adresse du service (Paramètres → Notifications), ou null si elle n'est pas renseignée. */
    async adresseService(cle: CleRoutage): Promise<string | null> {
        const p = await this.prisma.parametre.findUnique({ where: { cle: "routage_formulaires" } });
        const valeur = (p?.valeur as Record<string, string> | null)?.[cle]?.trim();
        return valeur || null;
    }

    /** Comptes actifs du personnel ayant l'un des rôles donnés (option : d'une délégation). */
    async personnel(roles: Role[], delegationId?: number | null): Promise<Destinataire[]> {
        return this.prisma.user.findMany({
            where: { statut: "ACTIF", role: { in: roles }, ...(delegationId !== undefined ? { delegationId: delegationId ?? -1 } : {}) },
            select: { email: true, prenoms: true },
        });
    }

    /**
     * Prévient un service de la CAPH-CI : son adresse (Paramètres → Notifications) et les comptes `aussi`.
     * Si aucune adresse n'est réglée et que `aussi` est vide, les comptes `secours` sont utilisés.
     */
    service(cle: CleRoutage, subject: string, contenu: Omit<ContenuMail, "salutation">, opts: { aussi?: Destinataire[]; secours?: Destinataire[] } = {}) {
        this.enArrierePlan(subject, async () => {
            const adresse = await this.adresseService(cle);
            const liste: Destinataire[] = [...(adresse ? [{ email: adresse }] : []), ...(opts.aussi ?? [])];
            await this.distribuer(liste.length ? liste : (opts.secours ?? []), subject, contenu);
        });
    }

    /** Envoie le même message à chaque destinataire (une seule fois par adresse), avec une salutation personnalisée. */
    envoyer(destinataires: Destinataire[], subject: string, contenu: Omit<ContenuMail, "salutation">) {
        this.enArrierePlan(subject, () => this.distribuer(destinataires, subject, contenu));
    }

    private async distribuer(destinataires: Destinataire[], subject: string, contenu: Omit<ContenuMail, "salutation">) {
        const vus = new Set<string>();
        const envois: Promise<boolean>[] = [];
        for (const d of destinataires) {
            const email = d.email.trim().toLowerCase();
            if (!email || vus.has(email)) continue;
            vus.add(email);
            envois.push(this.mail.notifier({ to: email, subject, contenu: { ...contenu, salutation: d.prenoms ? `Bonjour ${d.prenoms},` : "Bonjour," } }));
        }
        // Le pool SMTP de MailService limite le nombre de connexions simultanées.
        await Promise.all(envois);
    }

    /** Lance la tâche sans la faire attendre à la requête HTTP ; une erreur inattendue est seulement tracée. */
    private enArrierePlan(sujet: string, tache: () => Promise<void>) {
        setImmediate(() => {
            tache().catch((erreur: Error) => this.logger.error(`Notification « ${sujet} » non envoyée : ${erreur.message}`));
        });
    }

    lienBackoffice(chemin = "") {
        return `${this.config.get<string>("BACKOFFICE_URL") ?? ""}${chemin}`;
    }

    lienEspaceMembres(chemin = "") {
        return `${urlEspaceMembres(this.config)}${chemin}`;
    }
}
