import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma, Role } from "@prisma/client";
import bcrypt from "bcrypt";
import type { Response } from "express";
import { randomBytes } from "node:crypto";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { reference } from "../../common/utils/slug";
import { MailService } from "../../mail/mail.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { InvitationsService } from "../auth/invitations.service";
import { UploadsService } from "../uploads/uploads.service";
import { AdhesionQueryDto, DecisionDto, EtapeDto } from "./dto/memberships.dto";
import { AUTRES_PIECES_COMPLEMENT, LIBELLES_STATUT_ADHESION, SELECT_LISTE, nomDemandeur } from "./memberships.constants";

@Injectable()
export class MembershipsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly mail: MailService,
        private readonly invitations: InvitationsService,
        private readonly uploads: UploadsService,
    ) {}

    async liste(q: AdhesionQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DemandeAdhesionWhereInput = {
            statut: q.statut,
            typeDemandeur: q.typeDemandeur,
            nature: q.nature,
            ...(q.complementRecu === "1" ? { complementRecuLe: { not: null } } : {}),
            OR: recherche(q.q, ["numeroDossier", "denomination", "nom", "prenoms", "email", "telephone"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.demandeAdhesion.findMany({ where, select: SELECT_LISTE, orderBy: { createdAt: "desc" }, skip, take }),
            this.prisma.demandeAdhesion.count({ where }),
        ]);
        return resultat(
            items.map((d) => ({ ...d, nomDemandeur: nomDemandeur(d) })),
            total,
            page,
            limit,
        );
    }

    async detail(id: number) {
        const d = await this.prisma.demandeAdhesion.findUniqueOrThrow({
            where: { id },
            include: {
                pieces: true,
                typeHandicap: SEL.option,
                delegationSollicitee: SEL.delegation,
                delegationDerogatoire: SEL.delegation,
                adherent: { select: { id: true, numeroAdherent: true, denomination: true, nom: true, prenoms: true } },
                traiteePar: SEL.personne,
            },
        });
        return { ...d, nomDemandeur: nomDemandeur(d) };
    }

    async etape(id: number, dto: EtapeDto, user: UtilisateurConnecte) {
        const d = await this.prisma.demandeAdhesion.findUniqueOrThrow({ where: { id } });
        if (d.statut === "DECISION_COMMUNIQUEE") throw new BadRequestException("La décision a déjà été communiquée pour ce dossier.");

        const complement = dto.statut === "COMPLEMENT_DEMANDE";
        const pieces = complement ? [...new Set(dto.piecesManquantes ?? [])] : (d.complementPieces ?? []);
        const message = dto.message?.trim() || null;
        if (complement && pieces.length === 0) {
            throw new BadRequestException("Sélectionnez au moins une pièce manquante.");
        }
        if (complement) {
            const dejaFournies = new Set(((await this.prisma.demandeAdhesionPiece.findMany({ where: { demandeId: id }, select: { typePiece: true } })) ?? []).map((p) => p.typePiece));
            const deja = pieces.filter((p) => p !== AUTRES_PIECES_COMPLEMENT && dejaFournies.has(p));
            if (deja.length > 0) throw new BadRequestException(`Document(s) déjà reçu(s) : ${deja.join(", ")}.`);
        }
        if (complement && pieces.includes(AUTRES_PIECES_COMPLEMENT) && !message) {
            throw new BadRequestException("Précisez les autres pièces demandées.");
        }

        const maj = await this.prisma.demandeAdhesion.update({
            where: { id },
            data: {
                statut: dto.statut,
                traiteeParId: user.id,
                complementRecuLe: null,
                complementDemande: complement ? message : d.complementDemande,
                complementPieces: complement ? pieces : d.complementPieces,
            },
            select: SELECT_LISTE,
        });

        if (complement && d.email) {
            const listePieces = pieces.map((p) => `- ${p}`).join("\n");
            const texte = message ? `${listePieces}\n\nPrécision : ${message}` : listePieces;
            await this.mail.notifier({
                to: d.email,
                subject: `Dossier ${d.numeroDossier} : informations complémentaires demandées`,
                contenu: {
                    apercu: "Il nous manque des éléments pour étudier votre demande d'adhésion.",
                    titre: "Complément demandé",
                    salutation: "Bonjour,",
                    paragraphes: ["Pour poursuivre l'étude de votre demande d'adhésion, merci de nous transmettre les éléments suivants."],
                    encadre: { ton: "alerte", titre: "Éléments à fournir", texte },
                    details: [
                        ["N° de dossier", d.numeroDossier],
                        ["Étape", "Complément demandé"],
                    ],
                    note: "Rappelez votre numéro de dossier dans toutes vos correspondances.",
                },
            });
        }

        await this.tracer(user, `Dossier ${d.numeroDossier} : ${LIBELLES_STATUT_ADHESION[dto.statut]}`, id);
        return { ...maj, nomDemandeur: nomDemandeur(maj) };
    }
    /** Décision finale. Acceptation : création (ou réactivation) de l'adhérent et invitation des comptes. */
    async decider(id: number, dto: DecisionDto, user: UtilisateurConnecte) {
        const d = await this.prisma.demandeAdhesion.findUniqueOrThrow({ where: { id } });
        if (d.statut === "DECISION_COMMUNIQUEE") throw new BadRequestException("La décision a déjà été communiquée pour ce dossier.");
        const nom = nomDemandeur(d);

        if (dto.decision === "REFUSEE") {
            await this.prisma.demandeAdhesion.update({
                where: { id },
                data: { statut: "DECISION_COMMUNIQUEE", complementRecuLe: null, decision: "REFUSEE", motifDecision: dto.motif, dateDecision: new Date(), traiteeParId: user.id },
            });
            if (d.email) {
                await this.mail.notifier({
                    to: d.email,
                    subject: `Dossier ${d.numeroDossier} : décision sur votre demande d'adhésion`,
                    contenu: {
                        apercu: "Décision sur votre demande d'adhésion à la CAPH-CI.",
                        titre: "Décision sur votre demande",
                        salutation: "Bonjour,",
                        paragraphes: ["Après étude, votre demande d'adhésion à la CAPH-CI n'a pas été retenue."],
                        encadre: { ton: "erreur", titre: "Motif", texte: dto.motif! },
                        details: [
                            ["N° de dossier", d.numeroDossier],
                            ["Décision", "Non retenue"],
                        ],
                        note: "Pour toute question, contactez le secrétariat de la CAPH-CI en rappelant votre numéro de dossier.",
                    },
                });
            }
            await this.tracer(user, `Refus de l'adhésion ${d.numeroDossier} (${nom})`, id);
            return this.detail(id);
        }

        const comptesAInviter: { id: number; email: string; prenoms: string; role: Role }[] = [];

        await this.prisma.$transaction(async (tx) => {
            let adherentId = d.adherentId;
            if (d.nature === "RENOUVELLEMENT") {
                if (!adherentId) throw new BadRequestException("Ce renouvellement n'est rattaché à aucun adhérent existant.");
                await tx.adherent.update({ where: { id: adherentId }, data: { statut: "ACTIF", membreHonoraire: d.membreHonoraire } });
            } else {
                const adherent = await tx.adherent.create({
                    data: {
                        numeroAdherent: reference("ADH"),
                        type: d.typeDemandeur,
                        membreHonoraire: d.membreHonoraire,
                        telephone: d.telephone,
                        email: d.email,
                        ville: d.ville,
                        ...(d.typeDemandeur === "PERSONNE_MORALE"
                            ? {
                                  denomination: d.denomination,
                                  siege: d.siege,
                                  domaineZoneIntervention: d.domaineZoneIntervention,
                                  numeroRecepisse: d.numeroRecepisse,
                                  representantNom: d.representantNom,
                                  representantFonction: d.representantFonction,
                                  representantTelephone: d.representantTelephone,
                                  representantEmail: d.representantEmail,
                              }
                            : {
                                  nom: d.nom,
                                  prenoms: d.prenoms,
                                  dateNaissance: d.dateNaissance,
                                  lieuNaissance: d.lieuNaissance,
                                  pays: d.pays,
                                  commune: d.commune,
                                  quartier: d.quartier,
                                  profession: d.profession,
                                  categoriePersonne: d.categoriePersonne,
                                  categoriePrecision: d.categoriePrecision,
                                  besoinsAmenagement: d.besoinsAmenagement,
                                  tuteurNom: d.tuteurNom,
                                  tuteurContact: d.tuteurContact,
                                  typesHandicap: d.typeHandicapId ? { create: { typeHandicapId: d.typeHandicapId } } : undefined,
                              }),
                    },
                });
                adherentId = adherent.id;

                const comptes =
                    d.typeDemandeur === "PERSONNE_MORALE"
                        ? [
                              {
                                  role: Role.REPRESENTANT_HABILITE,
                                  nomComplet: d.representantNom,
                                  email: d.representantEmail,
                                  telephone: d.representantTelephone,
                                  fonction: d.representantFonction,
                              },
                              {
                                  role: Role.SECRETAIRE_GENERAL,
                                  nomComplet: d.secretaireNom,
                                  email: d.secretaireEmail,
                                  telephone: d.secretaireTelephone,
                                  fonction: "Secrétaire général",
                              },
                              {
                                  role: Role.TRESORIER,
                                  nomComplet: d.tresorierNom,
                                  email: d.tresorierEmail,
                                  telephone: d.tresorierTelephone,
                                  fonction: "Trésorier",
                              },
                          ]
                        : [
                              {
                                  role: Role.ADHERENT_PERSONNE_PHYSIQUE,
                                  nomComplet: `${d.prenoms ?? ""} ${d.nom ?? ""}`,
                                  email: d.email,
                                  telephone: d.telephone,
                                  fonction: null,
                              },
                          ];

                for (const c of comptes) {
                    const email = c.email?.trim().toLowerCase();
                    if (!email || (await tx.user.findUnique({ where: { email } }))) continue; // pas d'e-mail ou déjà un compte
                    const [prenoms, ...reste] = (c.nomComplet ?? "").trim().split(/\s+/);
                    const compte = await tx.user.create({
                        data: {
                            email,
                            prenoms: prenoms || "—",
                            nom: reste.join(" ") || "—",
                            telephone: c.telephone,
                            fonction: c.fonction,
                            role: c.role,
                            statut: "INVITE",
                            adherentId,
                            motDePasse: await bcrypt.hash(randomBytes(24).toString("hex"), 10), // inconnu : choisi via l'invitation
                        },
                    });
                    comptesAInviter.push(compte);
                }
            }
            await tx.demandeAdhesion.update({
                where: { id },
                data: {
                    statut: "DECISION_COMMUNIQUEE",
                    complementRecuLe: null,
                    decision: "ACCEPTEE",
                    motifDecision: null,
                    dateDecision: new Date(),
                    traiteeParId: user.id,
                    adherentId,
                },
            });
        });

        for (const c of comptesAInviter) {
            await this.invitations.inviter(c, `Votre demande d'adhésion à la CAPH-CI (dossier ${d.numeroDossier}) a été acceptée.`);
        }
        if (d.email && !comptesAInviter.some((c) => c.email === d.email?.toLowerCase())) {
            await this.mail.notifier({
                to: d.email,
                subject: `Bienvenue à la CAPH-CI — adhésion acceptée`,
                contenu: {
                    apercu: "Votre demande d'adhésion a été acceptée.",
                    titre: "Adhésion acceptée",
                    salutation: "Bonjour,",
                    paragraphes: [
                        "Nous avons le plaisir de vous informer que votre demande d'adhésion a été acceptée. Bienvenue dans le réseau de la CAPH-CI !",
                    ],
                    encadre: { ton: "succes", texte: "Ensemble pour une Côte d'Ivoire inclusive, accessible et solidaire." },
                    details: [
                        ["N° de dossier", d.numeroDossier],
                        ["Décision", "Acceptée"],
                    ],
                },
            });
        }
        await this.tracer(user, `Acceptation de l'adhésion ${d.numeroDossier} (${nom}) — ${comptesAInviter.length} compte(s) invité(s)`, id);
        return this.detail(id);
    }

    async piece(id: number, pieceId: number, res: Response, telecharger = false) {
        const piece = await this.prisma.demandeAdhesionPiece.findFirstOrThrow({ where: { id: pieceId, demandeId: id } });
        const chemin = this.uploads.chemin(piece.fichierUrl);
        if (telecharger) return res.download(chemin, piece.nomFichier);
        const type = piece.mimeType || "application/octet-stream";
        const ascii = piece.nomFichier.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/"/g, "");
        return res.sendFile(chemin, {
            headers: {
                "Content-Type": type,
                "Content-Disposition": `inline; filename="${ascii || "piece"}"; filename*=UTF-8''${encodeURIComponent(piece.nomFichier)}`,
            },
        });
    }

    private tracer(user: UtilisateurConnecte, action: string, id: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Formulaire · Adhésion", action, elementId: id });
    }
}
