import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { Prisma, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import { randomBytes } from "node:crypto";
import { LIBELLES_ROLES, ROLES_MEMBRES, ROLES_PERSONNEL, estMembre, estPersonnel } from "../../common/constants/roles";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { InvitationsService } from "../auth/invitations.service";
import { CreerUtilisateurDto, ModifierUtilisateurDto, UtilisateurQueryDto } from "./dto/users.dto";
import { DESCRIPTIONS, SELECT } from "./users.constants";

@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly invitations: InvitationsService,
    ) {}

    roles() {
        return (Object.keys(LIBELLES_ROLES) as Role[]).map((r) => ({
            value: r,
            label: LIBELLES_ROLES[r],
            description: DESCRIPTIONS[r],
            espace: estPersonnel(r) ? "personnel" : "membres",
        }));
    }

    async liste(q: UtilisateurQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.UserWhereInput = {
            role: q.role ?? (q.espace === "personnel" ? { in: ROLES_PERSONNEL } : q.espace === "membres" ? { in: ROLES_MEMBRES } : undefined),
            statut: q.statut,
            OR: recherche(q.q, ["nom", "prenoms", "email", "fonction"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({ where, select: SELECT, orderBy: [{ nom: "asc" }, { prenoms: "asc" }], skip, take }),
            this.prisma.user.count({ where }),
        ]);
        return resultat(
            items.map((u) => ({ ...u, roleLibelle: LIBELLES_ROLES[u.role] })),
            total,
            page,
            limit,
        );
    }

    async creer(dto: CreerUtilisateurDto, auteur: UtilisateurConnecte) {
        if (await this.prisma.user.findUnique({ where: { email: dto.email } })) throw new ConflictException("Un compte existe déjà avec cette adresse e-mail.");
        await this.verifierRattachement(dto.role, dto.adherentId, dto.delegationId);
        const user = await this.prisma.user.create({
            data: {
                ...dto,
                adherentId: estMembre(dto.role) ? dto.adherentId : null,
                delegationId: dto.role === "RESPONSABLE_DE_DELEGATION" ? dto.delegationId : null,
                statut: "INVITE",
                motDePasse: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
            },
            select: SELECT,
        });
        await this.invitations.inviter(user);
        await this.tracer(auteur, `Création du compte ${user.prenoms} ${user.nom} (${LIBELLES_ROLES[user.role]})`, user.id);
        return { ...user, roleLibelle: LIBELLES_ROLES[user.role] };
    }

    async modifier(id: number, dto: ModifierUtilisateurDto, auteur: UtilisateurConnecte) {
        const actuel = await this.prisma.user.findUniqueOrThrow({ where: { id } });
        const role = dto.role ?? actuel.role;

        if (id === auteur.id && ((dto.role && dto.role !== actuel.role) || dto.statut === "SUSPENDU")) {
            throw new BadRequestException("Vous ne pouvez pas modifier votre propre rôle ni suspendre votre compte.");
        }
        if (actuel.role === "ADMINISTRATEUR_GENERAL" && (role !== "ADMINISTRATEUR_GENERAL" || dto.statut === "SUSPENDU")) {
            const admins = await this.prisma.user.count({ where: { role: "ADMINISTRATEUR_GENERAL", statut: "ACTIF" } });
            if (admins <= 1) throw new BadRequestException("Il doit rester au moins un Administrateur général actif.");
        }
        if (dto.statut === "ACTIF" && actuel.statut === "INVITE") {
            throw new BadRequestException("Ce compte s'activera quand la personne aura choisi son mot de passe.");
        }

        const adherentId = dto.adherentId !== undefined ? dto.adherentId : actuel.adherentId;
        const delegationId = dto.delegationId !== undefined ? dto.delegationId : actuel.delegationId;
        await this.verifierRattachement(role, adherentId, delegationId);

        const user = await this.prisma.user.update({
            where: { id },
            data: {
                ...dto,
                adherentId: estMembre(role) ? adherentId : null,
                delegationId: role === "RESPONSABLE_DE_DELEGATION" ? delegationId : null,
            },
            select: SELECT,
        });
        if (dto.statut === "SUSPENDU" || (dto.role && dto.role !== actuel.role)) {
            await this.prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
        }

        const changements: string[] = [];
        if (dto.role && dto.role !== actuel.role) changements.push(`rôle ${LIBELLES_ROLES[actuel.role]} → ${LIBELLES_ROLES[dto.role]}`);
        if (dto.statut && dto.statut !== actuel.statut) changements.push(dto.statut === "SUSPENDU" ? "suspension" : "réactivation");
        await this.tracer(auteur, `Compte ${user.prenoms} ${user.nom} : ${changements.join(", ") || "informations modifiées"}`, id);
        return { ...user, roleLibelle: LIBELLES_ROLES[user.role] };
    }

    async renvoyerInvitation(id: number, auteur: UtilisateurConnecte) {
        const user = await this.prisma.user.findUniqueOrThrow({ where: { id } });
        if (user.statut !== "INVITE") throw new BadRequestException("Ce compte est déjà activé.");
        await this.invitations.inviter(user);
        await this.tracer(auteur, `Nouvel envoi de l'invitation à ${user.prenoms} ${user.nom}`, id);
    }

    private async verifierRattachement(role: Role, adherentId?: number | null, delegationId?: number | null) {
        if (estMembre(role)) {
            if (!adherentId) throw new BadRequestException("Un compte membre doit être rattaché à un adhérent.");
            const a = await this.prisma.adherent.findUnique({ where: { id: adherentId } });
            const attendu = role === "ADHERENT_PERSONNE_PHYSIQUE" ? "PERSONNE_PHYSIQUE" : "PERSONNE_MORALE";
            if (!a || a.type !== attendu) {
                throw new BadRequestException(
                    attendu === "PERSONNE_MORALE" ? "Ce rôle doit être rattaché à une OPH." : "Ce rôle doit être rattaché à un adhérent personne physique.",
                );
            }
        }
        if (role === "RESPONSABLE_DE_DELEGATION") {
            if (!delegationId || !(await this.prisma.delegation.findUnique({ where: { id: delegationId } }))) {
                throw new BadRequestException("Un responsable de délégation doit être rattaché à une délégation.");
            }
        }
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Utilisateurs & Rôles", action, elementId: id });
    }
}
