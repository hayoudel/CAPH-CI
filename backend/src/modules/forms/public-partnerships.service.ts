import { Injectable } from "@nestjs/common";
import { Role } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";
import { MailService } from "../../mail/mail.service";
import { NotificationsService } from "../../mail/notifications.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { DemandePartenariatPubliqueDto } from "./dto/public-partnerships.dto";

/** Référence lisible d'une demande de partenariat, tirée de son identifiant (ex. : PAR-2026-00012). */
export const referencePartenariat = (d: { id: number; createdAt: Date }) => `PAR-${d.createdAt.getFullYear()}-${String(d.id).padStart(5, "0")}`;

/** Demandes de partenariat envoyées depuis le site public, traitées dans Formulaire → Partenariats du back-office. */
@Injectable()
export class PublicPartnershipsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly mail: MailService,
        private readonly journal: ActivityLogService,
        private readonly notifications: NotificationsService,
    ) {}

    async envoyer(dto: DemandePartenariatPubliqueDto) {
        const d = await this.prisma.demandePartenariat.create({ data: { ...dto, fonction: dto.fonction || null } });
        const ref = referencePartenariat(d);
        await this.journal.enregistrer({
            utilisateurNom: d.responsable,
            module: "Formulaire · Partenariat",
            action: `Demande de partenariat reçue depuis le site (${d.organisation})`,
            elementId: d.id,
        });

        const details: [string, string][] = [
            ["Référence", ref],
            ["Organisation", d.organisation],
            ["Type d'organisation", d.typeOrganisation],
            ["Site internet", d.siteWeb ?? "—"],
            ["Domaine", d.domainePartenariat],
            ["Type de collaboration", d.typeCollaboration],
        ];
        // Accusé de réception au demandeur (même gabarit que les autres e-mails de la CAPH-CI)
        const envoye = await this.mail.notifier({
            to: d.email,
            subject: `Demande de partenariat reçue — ${ref}`,
            contenu: {
                apercu: "Votre demande de partenariat avec la CAPH-CI a bien été reçue.",
                titre: "Demande de partenariat reçue",
                salutation: `Bonjour ${d.responsable},`,
                paragraphes: [
                    "Nous avons bien reçu votre proposition de partenariat avec la CAPH-CI. Elle sera étudiée par nos équipes.",
                    "Nous reviendrons vers vous par e-mail ou par téléphone.",
                ],
                details,
                note: "Conservez cette référence : elle vous sera demandée pour toute correspondance.",
            },
        });
        if (envoye) await this.prisma.demandePartenariat.update({ where: { id: d.id }, data: { accuseEnvoyeLe: new Date() } });

        // Alerte au service « Partenariat » (Paramètres → Notifications) ; à défaut, Direction et Communication
        this.notifications.service(
            "partenariat",
            `Nouvelle demande de partenariat — ${d.organisation}`,
            {
                apercu: "Une demande de partenariat vient d'arriver depuis le site.",
                titre: "Nouvelle demande de partenariat",
                paragraphes: ["Une demande de partenariat a été envoyée depuis le site. Elle attend son traitement dans Formulaire → Partenariats."],
                details: [...details, ["Responsable", `${d.responsable}${d.fonction ? ` (${d.fonction})` : ""}`], ["E-mail", d.email], ["Téléphone", d.telephone]],
                encadre: { ton: "info", titre: "Message", texte: d.message },
                bouton: { libelle: "Ouvrir les demandes de partenariat", url: this.notifications.lienBackoffice("/formulaire") },
            },
            { secours: await this.notifications.personnel([Role.DIRECTION, Role.COMMUNICATION]) },
        );

        return {
            reference: ref,
            message: "Votre demande de partenariat a bien été envoyée. Un accusé de réception vous a été adressé par e-mail.",
            createdAt: d.createdAt,
        };
    }
}
