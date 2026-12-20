import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { DemandeAdhesion, Role } from "@prisma/client";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { PrismaService } from "../../prisma/prisma.service";
import { reference } from "../../common/utils/slug";
import { MailService } from "../../mail/mail.service";
import { NotificationsService } from "../../mail/notifications.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { ReferencesService } from "../references/references.service";
import { UploadsService } from "../uploads/uploads.service";
import { ComplementMultipartDto, DemandeAdhesionPubliqueDto, DepotMultipartDto, SuiviDemandeDto } from "./dto/public-memberships.dto";
import { LIBELLES_STATUT_ADHESION, nomDemandeur } from "./memberships.constants";
import { PIECES_ADHESION, PIECES_MAX } from "./public-memberships.constants";

/** Demande d'adhésion déposée depuis le site public, suivie avec le n° de dossier et l'e-mail. */
@Injectable()
export class PublicMembershipsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly uploads: UploadsService,
        private readonly mail: MailService,
        private readonly journal: ActivityLogService,
        private readonly notifications: NotificationsService,
    ) {}

    exigences() {
        return PIECES_ADHESION;
    }

    async deposer(corps: DepotMultipartDto, fichiers: Express.Multer.File[] = []) {
        const dto = await this.lireFormulaire(corps.donnees);
        // Une pièce n'est exigée que si le type de demandeur en a d'obligatoires (ex. : pièce d'identité d'une personne physique)
        if (!fichiers.length && PIECES_ADHESION[dto.typeDemandeur].some((p) => p.obligatoire))
            throw new BadRequestException("Joignez au moins une pièce justificative.");
        const types = this.lireTypes(corps.typesPieces, fichiers.length);

        // Renouvellement : rattachement à l'adhérent existant
        let adherentId: number | null = null;
        if (dto.nature === "RENOUVELLEMENT") {
            const existant = await this.prisma.adherent.findUnique({ where: { numeroAdherent: dto.numeroAdherent!.trim() } });
            if (!existant || existant.type !== dto.typeDemandeur) throw new BadRequestException("Numéro d'adhérent inconnu pour ce type de demandeur.");
            adherentId = existant.id;
        }
        for (const id of [dto.delegationSolliciteeId, dto.delegationDerogatoireId]) {
            if (id && !(await this.prisma.delegation.findUnique({ where: { id } }))) throw new BadRequestException("Délégation inconnue.");
        }
        await this.referentiels.verifier(dto.typeHandicapId, "TYPE_HANDICAP");

        // Fichiers enregistrés en privé avant la création (tout est validé à ce stade)
        const pieces = [];
        for (const [i, f] of fichiers.entries()) {
            const e = await this.uploads.enregistrer(f, true);
            pieces.push({ typePiece: types[i], nomFichier: e.nomFichier, fichierUrl: e.url, mimeType: e.mimeType, taille: e.taille });
        }

        const { numeroAdherent: _numero, ...donnees } = dto;
        const demande = await this.prisma.demandeAdhesion.create({
            data: {
                ...donnees, adherentId, numeroDossier: reference("DOS"), statut: "DEMANDE_RECUE", pieces: { create: pieces },
            },
        });
        await this.journal.enregistrer({
            utilisateurNom: nomDemandeur(demande),
            module: "Formulaire · Adhésion",
            action: `Dépôt en ligne du dossier ${demande.numeroDossier} (${dto.typeDemandeur === "PERSONNE_MORALE" ? "OPH" : "personne physique"})`,
            elementId: demande.id,
        });
        const destinataire = demande.email ?? demande.representantEmail;
        if (destinataire) {
            await this.mail.notifier({
                to: destinataire,
                subject: `Demande d'adhésion reçue — dossier ${demande.numeroDossier}`,
                contenu: {
                    apercu: "Votre demande d'adhésion à la CAPH-CI a bien été reçue.",
                    titre: "Demande d'adhésion reçue",
                    salutation: "Bonjour,",
                    paragraphes: [
                        "Nous avons bien reçu votre demande d'adhésion à la CAPH-CI. Elle sera étudiée par le service des adhésions.",
                        "Vous pouvez suivre l'avancement de votre dossier sur le site avec votre numéro de dossier et cette adresse e-mail.",
                    ],
                    details: [
                        ["N° de dossier", demande.numeroDossier],
                        ["Demandeur", nomDemandeur(demande)],
                        ["Pièces jointes", String(pieces.length)],
                    ],
                    note: "Conservez ce numéro : il vous sera demandé pour toute correspondance.",
                },
            });
        }
        await this.alerterPersonnel(demande, {
            subject: `Nouvelle demande d'adhésion ${demande.numeroDossier} — ${nomDemandeur(demande)}`,
            apercu: "Un dossier d'adhésion vient d'être déposé en ligne.",
            titre: "Nouvelle demande d'adhésion",
            paragraphe: "Un dossier vient d'être déposé depuis le site. Il attend sa vérification dans l'Espace Formulaire du back-office.",
            details: [["Pièces jointes", String(pieces.length)]],
        });
        return { numeroDossier: demande.numeroDossier, statut: demande.statut, statutLibelle: LIBELLES_STATUT_ADHESION[demande.statut] };
    }

    async suivre(dto: SuiviDemandeDto) {
        const d = await this.trouver(dto);
        return {
            numeroDossier: d.numeroDossier,
            nature: d.nature,
            typeDemandeur: d.typeDemandeur,
            demandeur: nomDemandeur(d),
            statut: d.statut,
            statutLibelle: d.decision === "ACCEPTEE" ? "Adhésion acceptée" : d.decision === "REFUSEE" ? "Demande non retenue" : LIBELLES_STATUT_ADHESION[d.statut],
            complementDemande: d.statut === "COMPLEMENT_DEMANDE" ? d.complementDemande : null,
            complementPieces: d.statut === "COMPLEMENT_DEMANDE" ? (d.complementPieces ?? []) : [],
            decision: d.decision,
            motifDecision: d.decision === "REFUSEE" ? d.motifDecision : null,
            dateDecision: d.dateDecision,
            pieces: d.pieces.map((p) => ({ typePiece: p.typePiece, nomFichier: p.nomFichier, createdAt: p.createdAt })),
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
        };
    }

    /** Réponse à une demande de complément : nouvelles pièces, le dossier repasse en vérification. */
    async completer(dto: ComplementMultipartDto, fichiers: Express.Multer.File[] = []) {
        const d = await this.trouver(dto);
        if (d.statut !== "COMPLEMENT_DEMANDE") throw new BadRequestException("Aucun complément n'est demandé pour ce dossier.");
                const demandes = (d.complementPieces ?? []).filter((p) => p !== "Autres pièces (facultatif)");
        if (!fichiers.length) throw new BadRequestException("Joignez les documents demandés.");
        if (d.pieces.length + fichiers.length > PIECES_MAX) throw new BadRequestException(`Nombre maximum de ${PIECES_MAX} pièces atteint pour ce dossier.`);
        const types = this.lireTypes(dto.typesPieces, fichiers.length);
        for (const attendu of demandes) {
            if (!types.includes(attendu)) {
                throw new BadRequestException(`Document manquant : ${attendu}.`);
            }
        }
        const pieces = [];
        for (const [i, f] of fichiers.entries()) {
            const e = await this.uploads.enregistrer(f, true);
            pieces.push({ typePiece: types[i], nomFichier: e.nomFichier, fichierUrl: e.url, mimeType: e.mimeType, taille: e.taille });
        }
        const complement = dto.message?.trim()
            ? `${d.complementDemande ?? ""}\n\n— Réponse du demandeur (${new Date().toLocaleDateString("fr-FR")}) :\n${dto.message.trim()}`.trim()
            : d.complementDemande;
        await this.prisma.demandeAdhesion.update({
            where: { id: d.id },
            data: {
                statut: "VERIFICATION", complementDemande: complement, complementRecuLe: new Date(), pieces: { create: pieces },
            },
        });
        await this.journal.enregistrer({
            utilisateurNom: nomDemandeur(d),
            module: "Formulaire · Adhésion",
            action: `Complément apporté au dossier ${d.numeroDossier} (${pieces.length} pièce(s))`,
            elementId: d.id,
        });
        await this.alerterPersonnel(d, {
            subject: `Dossier ${d.numeroDossier} : complément reçu`,
            apercu: "Le demandeur a répondu à votre demande de complément.",
            titre: "Complément reçu",
            paragraphe: "Le demandeur a répondu à la demande de complément. Le dossier est repassé à l'étape « Vérification ».",
            details: [["Nouvelles pièces", String(pieces.length)]],
            message: dto.message?.trim(),
        });
        return this.suivre(dto);
    }

    // ─── Interne ───

    /**
     * Prévient le service des adhésions à l'adresse « Adhésion » de Paramètres → Notifications,
     * ainsi que l'agent qui suit déjà le dossier. Sans adresse réglée : les Gestionnaires des adhésions.
     */
    private async alerterPersonnel(
        d: DemandeAdhesion,
        m: { subject: string; apercu: string; titre: string; paragraphe: string; details: [string, string][]; message?: string },
    ) {
        const suivi = d.traiteeParId ? await this.prisma.user.findUnique({ where: { id: d.traiteeParId }, select: { email: true, prenoms: true } }) : null;
        this.notifications.service(
            "adhesion",
            m.subject,
            {
                apercu: m.apercu,
                titre: m.titre,
                paragraphes: [m.paragraphe],
                details: [
                    ["N° de dossier", d.numeroDossier],
                    ["Demandeur", nomDemandeur(d)],
                    ["Type", d.typeDemandeur === "PERSONNE_MORALE" ? "Organisation (OPH)" : "Personne physique"],
                    ...m.details,
                ],
                encadre: m.message ? { ton: "info", titre: "Message du demandeur", texte: m.message } : undefined,
                bouton: { libelle: "Ouvrir les demandes d'adhésion", url: this.notifications.lienBackoffice("/formulaire") },
            },
            { aussi: suivi ? [suivi] : [], secours: await this.notifications.personnel([Role.GESTIONNAIRE_DES_ADHESIONS]) },
        );
    }

    private async trouver(dto: SuiviDemandeDto) {
        const d = await this.prisma.demandeAdhesion.findUnique({
            where: { numeroDossier: dto.numeroDossier },
            include: { pieces: { orderBy: { createdAt: "asc" } } },
        });
        const emails = [d?.email, d?.representantEmail].filter(Boolean).map((e) => e!.toLowerCase());
        // Même message si le dossier n'existe pas ou si l'e-mail ne correspond pas
        if (!d || !emails.includes(dto.email)) throw new NotFoundException("Aucun dossier ne correspond à ce numéro et à cette adresse e-mail.");
        return d;
    }

    private async lireFormulaire(json: string) {
        let brut: unknown;
        try {
            brut = JSON.parse(json);
        } catch {
            throw new BadRequestException("Le formulaire est illisible (JSON attendu dans « donnees »).");
        }
        const dto = plainToInstance(DemandeAdhesionPubliqueDto, brut);
        const erreurs = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
        if (erreurs.length) {
            throw new BadRequestException({
                message: "Certaines informations sont invalides.",
                erreurs: erreurs.map((e) => ({ champ: e.property, messages: Object.values(e.constraints ?? {}) })),
            });
        }
        if (!dto.email && !dto.representantEmail) throw new BadRequestException("Une adresse e-mail est nécessaire pour suivre votre dossier.");
        return dto;
    }

    private lireTypes(json: string | undefined, nombre: number): string[] {
        if (nombre > PIECES_MAX) throw new BadRequestException(`${PIECES_MAX} pièces maximum.`);
        let types: unknown = [];
        try {
            types = json ? JSON.parse(json) : [];
        } catch {
            throw new BadRequestException("« typesPieces » doit être une liste JSON.");
        }
        const liste = Array.isArray(types) ? types : [];
        return Array.from({ length: nombre }, (_, i) => (typeof liste[i] === "string" && liste[i].trim() ? String(liste[i]).trim().slice(0, 150) : "Pièce jointe"));
    }
}
