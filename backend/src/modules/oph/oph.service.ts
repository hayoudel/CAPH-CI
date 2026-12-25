import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, StatutValidation } from "@prisma/client";
import type { Response } from "express";
import { filtreOphDelegation, peutLire, peutValider, validationsDe } from "../../common/constants/permissions";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { SEL } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { MailService } from "../../mail/mail.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { UploadsService } from "../uploads/uploads.service";
import { AnnuaireQueryDto, SoumissionsQueryDto } from "./dto/oph.dto";
import { LIBELLES, MODULES_SOUMISSION, ModuleSoumission, SELECT_FICHE } from "./oph.constants";

@Injectable()
export class OphService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
        private readonly mail: MailService,
        private readonly uploads: UploadsService,
    ) {}

    /** Cartes OPH avec le nombre de soumissions en attente, limité aux modules que le rôle valide. */
    async cartes(user: UtilisateurConnecte, q?: string) {
        const ophs = await this.prisma.adherent.findMany({
            where: { type: "PERSONNE_MORALE", ...filtreOphDelegation(user), OR: recherche(q, ["denomination", "sigle", "ville", "siege"]) },
            select: {
                id: true,
                denomination: true,
                sigle: true,
                logoUrl: true,
                ville: true,
                statut: true,
                region: SEL.option,
                _count: {
                    select: {
                        actualites: { where: { statutValidation: "EN_ATTENTE" } },
                        projets: { where: { statutValidation: "EN_ATTENTE" } },
                        opportunites: { where: { statutValidation: "EN_ATTENTE" } },
                        evenements: { where: { statutValidation: "EN_ATTENTE" } },
                        rapports: { where: { statut: "SOUMIS" } },
                    },
                },
            },
            orderBy: { denomination: "asc" },
        });
        // Les documents ne sont plus traités depuis l'Espace OPH ; les rapports reçus (non encore lus) y sont comptés
        const modules = validationsDe(user.role).filter((m) => m !== "documents");
        const rapports = peutLire(user.role, "rapports");
        return ophs.map(({ _count, ...o }) => {
            const tous: Record<string, number> = {
                news: _count.actualites,
                projects: _count.projets,
                opportunities: _count.opportunites,
                events: _count.evenements,
            };
            const enAttente = Object.fromEntries(modules.map((m) => [m, tous[m]])) as Partial<Record<ModuleSoumission | "rapports", number>>;
            if (rapports) enAttente.rapports = _count.rapports;
            const total = modules.reduce((t, m) => t + tous[m], 0) + (rapports ? _count.rapports : 0);
            return { ...o, enAttente, totalEnAttente: total };
        });
    }

    /** Liste courte pour les sélecteurs « Organisation ». */
    options() {
        return this.prisma.adherent.findMany({
            where: { type: "PERSONNE_MORALE", statut: "ACTIF" },
            select: { id: true, denomination: true, sigle: true },
            orderBy: { denomination: "asc" },
        });
    }

    async fiche(id: number, user?: UtilisateurConnecte) {
        const fiche = await this.prisma.adherent.findFirst({
            where: { id, type: "PERSONNE_MORALE", ...(user ? filtreOphDelegation(user) : {}) },
            select: SELECT_FICHE,
        });
        if (!fiche) throw new NotFoundException("Organisation introuvable.");
        return fiche;
    }

    async annuaire(q: AnnuaireQueryDto, user: UtilisateurConnecte) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.AdherentWhereInput = {
            type: "PERSONNE_MORALE",
            regionId: q.regionId,
            ...filtreOphDelegation(user),
            ...(q.delegationId && { AND: [{ delegationsOph: { some: { id: q.delegationId } } }] }),
            typesHandicap: q.typeHandicapId ? { some: { typeHandicapId: q.typeHandicapId } } : undefined,
            OR: recherche(q.q, ["denomination", "sigle", "ville", "domaineZoneIntervention", "representantNom"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.adherent.findMany({ where, select: SELECT_FICHE, orderBy: { denomination: "asc" }, skip, take }),
            this.prisma.adherent.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    /** Un rôle ne consulte que les soumissions des modules qu'il valide. */
    private verifierModule(module: ModuleSoumission, user: UtilisateurConnecte) {
        if (!MODULES_SOUMISSION.includes(module)) throw new NotFoundException("Module inconnu.");
        if (!peutValider(user.role, module)) throw new ForbiddenException("Votre rôle ne permet pas de traiter ce type de soumission.");
    }

    async soumissions(adherentId: number, q: SoumissionsQueryDto, user: UtilisateurConnecte) {
        this.verifierModule(q.module, user);
        await this.fiche(adherentId, user);
        const { skip, take, page, limit } = paginer(q);
        // Les brouillons des OPH (pas encore soumis) ne sont jamais visibles par le personnel.
        const statutValidation: Prisma.EnumStatutValidationFilter =
            q.statutValidation && q.statutValidation !== "BROUILLON" ? { equals: q.statutValidation } : { not: "BROUILLON" };
        const where = {
            adherentId,
            soumisParId: { not: null },
            statutValidation,
            OR: recherche(q.q, ["titre"]),
        };
        const commun = { orderBy: { createdAt: "desc" as const }, skip, take };
        switch (q.module) {
            case "news": {
                const [items, total] = await this.prisma.$transaction([
                    this.prisma.actualite.findMany({ where, ...commun, include: { categorie: SEL.option, soumisPar: SEL.personne, valideePar: SEL.personne } }),
                    this.prisma.actualite.count({ where }),
                ]);
                return resultat(items, total, page, limit);
            }
            case "projects": {
                const [items, total] = await this.prisma.$transaction([
                    this.prisma.projet.findMany({
                        where,
                        ...commun,
                        include: { domaine: SEL.domaine, region: SEL.option, soumisPar: SEL.personne, validePar: SEL.personne },
                    }),
                    this.prisma.projet.count({ where }),
                ]);
                return resultat(items, total, page, limit);
            }
            case "opportunities": {
                const [items, total] = await this.prisma.$transaction([
                    this.prisma.opportunite.findMany({
                        where,
                        ...commun,
                        include: { type: SEL.option, region: SEL.option, soumisPar: SEL.personne, valideePar: SEL.personne },
                    }),
                    this.prisma.opportunite.count({ where }),
                ]);
                return resultat(items, total, page, limit);
            }
            case "events": {
                const [items, total] = await this.prisma.$transaction([
                    this.prisma.evenement.findMany({ where, ...commun, include: { type: SEL.option, soumisPar: SEL.personne, validePar: SEL.personne } }),
                    this.prisma.evenement.count({ where }),
                ]);
                return resultat(items, total, page, limit);
            }
            case "documents": {
                const [items, total] = await this.prisma.$transaction([
                    this.prisma.document.findMany({ where, ...commun, include: { categorie: SEL.option, soumisPar: SEL.personne, validePar: SEL.personne } }),
                    this.prisma.document.count({ where }),
                ]);
                return resultat(items, total, page, limit);
            }
        }
    }

    /** Valider ou refuser une soumission EN_ATTENTE. Une validation publie le contenu. */
    async decider(module: ModuleSoumission, id: number, decision: "VALIDEE" | "REFUSEE", user: UtilisateurConnecte, motif?: string) {
        this.verifierModule(module, user);

        const maintenant = new Date();
        const valide = decision === "VALIDEE";
        const commun = { statutValidation: decision, motifRefus: valide ? null : motif };
        const where = { id, statutValidation: "EN_ATTENTE" as const, adherentId: { not: null }, soumisParId: { not: null } };

        // Mise à jour conditionnelle : deux validateurs simultanés ne peuvent pas décider deux fois.
        let count = 0;
        switch (module) {
            case "news":
                ({ count } = await this.prisma.actualite.updateMany({
                    where,
                    data: { ...commun, valideeParId: user.id, valideeLe: maintenant, ...(valide && { statut: "PUBLIEE", datePublication: maintenant }) },
                }));
                break;
            case "projects":
                ({ count } = await this.prisma.projet.updateMany({
                    where,
                    data: { ...commun, valideParId: user.id, valideLe: maintenant, ...(valide && { statutPublication: "PUBLIEE" }) },
                }));
                break;
            case "opportunities":
                ({ count } = await this.prisma.opportunite.updateMany({
                    where,
                    data: { ...commun, valideeParId: user.id, valideeLe: maintenant, ...(valide && { statut: "PUBLIEE", datePublication: maintenant }) },
                }));
                break;
            case "events":
                ({ count } = await this.prisma.evenement.updateMany({
                    where,
                    data: { ...commun, valideParId: user.id, valideLe: maintenant, ...(valide && { statut: "PUBLIEE" }) },
                }));
                break;
            case "documents":
                ({ count } = await this.prisma.document.updateMany({
                    where,
                    data: { ...commun, valideParId: user.id, valideLe: maintenant, ...(valide && { statut: "PUBLIEE" }) },
                }));
                break;
        }
        if (count !== 1) throw new BadRequestException("Cette soumission n'est plus en attente de validation.");

        const element = await this.element(module, id);
        await this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: `Espace OPH · ${LIBELLES[module].module}`,
            action: `${valide ? "Validation" : "Refus"} de ${LIBELLES[module].article} « ${element.titre} » (${element.adherent?.sigle ?? element.adherent?.denomination ?? "OPH"})`,
            elementId: id,
        });

        if (element.soumisPar?.email) {
            await this.mail.notifier({
                to: element.soumisPar.email,
                subject: valide ? `Votre proposition « ${element.titre} » est publiée` : `Votre proposition « ${element.titre} » n'a pas été retenue`,
                contenu: {
                    apercu: valide ? "Votre proposition a été validée et publiée par la CAPH-CI." : "Votre proposition n'a pas été retenue.",
                    titre: valide ? "Proposition validée" : "Proposition non retenue",
                    salutation: `Bonjour ${element.soumisPar.prenoms},`,
                    paragraphes: [
                        valide
                            ? `Bonne nouvelle : votre proposition a été validée par la CAPH-CI et est maintenant publiée sur le site.`
                            : `Votre proposition a été examinée par la CAPH-CI mais n'a pas été retenue.`,
                    ],
                    details: [
                        ["Proposition", element.titre],
                        ["Rubrique", LIBELLES[module].module],
                    ],
                    encadre: !valide && motif ? { ton: "alerte", titre: "Motif", texte: motif } : undefined,
                    note: valide ? undefined : "Vous pouvez corriger et proposer à nouveau ce contenu depuis votre espace membres.",
                },
            });
        }
        return element;
    }

    private async element(module: ModuleSoumission, id: number) {
        const inclure = {
            adherent: SEL.adherent,
            soumisPar: { select: { id: true, nom: true, prenoms: true, email: true } },
        };
        switch (module) {
            case "news":
                return this.prisma.actualite.findUniqueOrThrow({ where: { id }, include: { ...inclure, valideePar: SEL.personne, categorie: SEL.option } });
            case "projects":
                return this.prisma.projet.findUniqueOrThrow({ where: { id }, include: { ...inclure, validePar: SEL.personne, domaine: SEL.domaine } });
            case "opportunities":
                return this.prisma.opportunite.findUniqueOrThrow({ where: { id }, include: { ...inclure, valideePar: SEL.personne, type: SEL.option } });
            case "events":
                return this.prisma.evenement.findUniqueOrThrow({ where: { id }, include: { ...inclure, validePar: SEL.personne, type: SEL.option } });
            case "documents":
                return this.prisma.document.findUniqueOrThrow({ where: { id }, include: { ...inclure, validePar: SEL.personne, categorie: SEL.option } });
        }
    }

    async detailSoumission(module: ModuleSoumission, id: number, user: UtilisateurConnecte) {
        this.verifierModule(module, user);
        const element = await this.element(module, id);
        if (element.statutValidation === StatutValidation.BROUILLON) throw new NotFoundException("Soumission introuvable.");
        const piecesJointes =
            module === "news"
                ? await this.prisma.pieceJointe.findMany({ where: { actualiteId: id }, orderBy: { createdAt: "asc" } })
                : module === "projects"
                  ? await this.prisma.pieceJointe.findMany({ where: { projetId: id }, orderBy: { createdAt: "asc" } })
                  : [];
        return { ...element, piecesJointes };
    }

    /** Fichier d'une soumission (pièce jointe d'une actualité ou d'un projet, ou document proposé). */
    async telechargerPiece(module: ModuleSoumission, id: number, pieceId: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        this.verifierModule(module, user);
        if (module === "documents") {
            const doc = await this.prisma.document.findFirst({ where: { id, adherentId: { not: null }, statutValidation: { not: "BROUILLON" } } });
            if (!doc) throw new NotFoundException("Document introuvable.");
            return this.uploads.envoyer(res, doc.fichierUrl, doc.nomFichier, apercu);
        }
        const piece = await this.prisma.pieceJointe.findFirst({
            where: {
                id: pieceId,
                ...(module === "news" ? { actualiteId: id, actualite: { statutValidation: { not: "BROUILLON" } } } : {}),
                ...(module === "projects" ? { projetId: id, projet: { statutValidation: { not: "BROUILLON" } } } : {}),
            },
        });
        if (!piece || (module !== "news" && module !== "projects")) throw new NotFoundException("Pièce jointe introuvable.");
        return this.uploads.envoyer(res, piece.fichierUrl, piece.nomFichier, apercu);
    }
}
