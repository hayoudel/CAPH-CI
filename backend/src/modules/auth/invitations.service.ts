import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { User } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { LIBELLES_ROLES, estPersonnel } from "../../common/constants/roles";
import { MailService } from "../../mail/mail.service";
import { urlEspaceMembres } from "../../common/utils/urls";
import { PrismaService } from "../../prisma/prisma.service";

/** Invitation : lien (7 jours) pour choisir son mot de passe ; le compte passe alors de INVITE à ACTIF. */
@Injectable()
export class InvitationsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly mail: MailService,
        private readonly config: ConfigService,
    ) {}

    async inviter(user: Pick<User, "id" | "email" | "prenoms" | "role">, contexte?: string) {
        const token = randomBytes(32).toString("hex");
        await this.prisma.$transaction([
            this.prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
            this.prisma.passwordResetToken.create({
                data: { userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 7 * 86_400_000) },
            }),
        ]);
        const base = estPersonnel(user.role) ? this.config.get<string>("BACKOFFICE_URL") : urlEspaceMembres(this.config);
        const lien = `${base}/reinitialiser-mot-de-passe?token=${token}&invitation=1`;
        const espace = estPersonnel(user.role) ? "le back-office" : "l'espace membres";
        await this.mail.notifier({
            to: user.email,
            subject: "Activez votre compte CAPH-CI",
            contenu: {
                apercu: `Votre compte ${LIBELLES_ROLES[user.role]} vous attend.`,
                titre: "Bienvenue à la CAPH-CI",
                salutation: `Bonjour ${user.prenoms},`,
                paragraphes: [
                    ...(contexte ? [contexte] : []),
                    `Un compte a été créé pour vous sur ${espace} de la CAPH-CI. Pour l'activer, choisissez votre mot de passe.`,
                ],
                details: [
                    ["Rôle", LIBELLES_ROLES[user.role]],
                    ["Identifiant", user.email],
                ],
                bouton: { libelle: "Activer mon compte", url: lien },
                note: "Ce lien est valable 7 jours. Passé ce délai, demandez un nouvel envoi à l'administrateur.",
            },
        });
    }
}
