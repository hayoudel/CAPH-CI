import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import type { Response } from "express";
import { Role } from "@prisma/client";
import { VALIDATIONS } from "../../common/constants/permissions";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { verifierPeriode } from "../../common/utils/content.helpers";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { slugUnique } from "../../common/utils/slug";
import { NotificationsService } from "../../mail/notifications.service";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import { verifierDomaine } from "../references/domains.utils";
import { ReferencesService } from "../references/references.service";
import { UploadsService } from "../uploads/uploads.service";
import {
    ActualiteMembreMajDto,
    DocumentMembreMajDto,
    EvenementMembreMajDto,
    OpportuniteMembreMajDto,
    ProjetMembreMajDto,
    PropositionQueryDto,
} from "./dto/member.dto";
import {
    AVEC_PIECES,
    DROITS_PROPOSITION,
    INCLUDE_PROPOSITION,
    LIBELLES_PROPOSITION,
    SELECT_PIECE,
    STATUTS_EDITABLES,
    STATUTS_MODIFIABLES,
    TYPES_PROPOSITION,
    TypeAvecPieces,
    TypeProposition,
    aLeDroit,
} from "./member.constants";
import { adherentDuMembre, verifierFichierPrive, verifierImagePublique } from "./member.helpers";

/** Données d'une proposition, selon son type (DTO déjà validé par le ValidationPipe). */
type Donnees = ActualiteMembreMajDto | ProjetMembreMajDto | OpportuniteMembreMajDto | EvenementMembreMajDto | DocumentMembreMajDto;

/**
 * Les cinq tables partagent le même cycle de soumission (adherentId, soumisParId, statutValidation, motifRefus).
 * Ce sous-ensemble de l'API Prisma permet de les traiter avec un seul service.
 */
interface Modele {
    findFirst(args: object): Promise<Record<string, unknown> | null>;
    findMany(args: object): Promise<Record<string, unknown>[]>;
    findUnique(args: object): Promise<Record<string, unknown> | null>;
    count(args: object): Promise<number>;
    create(args: object): Promise<Record<string, unknown>>;
    update(args: object): Promise<Record<string, unknown>>;
    updateMany(args: object): Promise<{ count: number }>;
    delete(args: object): Promise<Record<string, unknown>>;
}

@Injectable()
export class MemberProposalsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly referentiels: ReferencesService,
        private readonly journal: ActivityLogService,
        private readonly uploads: UploadsService,
        private readonly notifications: NotificationsService,
    ) {}

    private modele(type: TypeProposition): Modele {
        const modeles: Record<TypeProposition, unknown> = {
            news: this.prisma.actualite,
            projects: this.prisma.projet,
            opportunities: this.prisma.opportunite,
            events: this.prisma.evenement,
            documents: this.prisma.document,
        };
        return modeles[type] as Modele;
    }

    /** Vérifie le type demandé et le droit du rôle à le rédiger. */
    verifierType(type: string, user: UtilisateurConnecte): asserts type is TypeProposition {
        if (!TYPES_PROPOSITION.includes(type as TypeProposition)) throw new NotFoundException("Type de proposition inconnu.");
        if (!aLeDroit(user.role, DROITS_PROPOSITION[type as TypeProposition])) {
            throw new ForbiddenException("Votre rôle ne permet pas de proposer ce type de contenu.");
        }
    }

    // ─── Lecture ───

    async liste(type: string, q: PropositionQueryDto, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        const a = await adherentDuMembre(this.prisma, user, { oph: true });
        const { skip, take, page, limit } = paginer(q);
        const where = { adherentId: a.id, soumisParId: { not: null }, statutValidation: q.statutValidation, OR: recherche(q.q, ["titre"]) };
        const [items, total] = await Promise.all([
            this.modele(type).findMany({ where, include: INCLUDE_PROPOSITION[type], orderBy: { updatedAt: "desc" }, skip, take }),
            this.modele(type).count({ where }),
        ]);
        return resultat(items.map((i) => this.nettoyer(type, i)), total, page, limit);
    }

    async detail(type: string, id: number, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        return this.nettoyer(type, await this.trouver(type, id, user));
    }

    // ─── Rédaction ───

    async creer(type: TypeProposition, dto: Donnees, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        await this.verifier(type, dto);
        const titre = (dto as { titre: string }).titre;
        const slug = type === "documents" ? undefined : await slugUnique(titre, async (s) => !!(await this.modele(type).findUnique({ where: { slug: s } })));
        const element = await this.modele(type).create({
            data: {
                ...dto,
                ...(slug && { slug }),
                adherentId: a.id,
                soumisParId: user.id,
                statutValidation: "BROUILLON",
            },
            include: INCLUDE_PROPOSITION[type],
        });
        await this.tracer(user, type, `Création (brouillon) de ${LIBELLES_PROPOSITION[type].article} « ${titre} »`, element.id as number);
        return this.nettoyer(type, element);
    }

    async modifier(type: TypeProposition, id: number, dto: Donnees, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const actuel = await this.modifiable(type, id, user, { publiee: true });
        await this.verifier(type, dto, actuel);
        const republication = actuel.statutValidation === "VALIDEE";
        // Une publication validée modifiée repasse en brouillon : retirée du site jusqu'à la nouvelle validation
        const element = await this.modele(type).update({
            where: { id },
            data: { ...dto, ...(republication && { statutValidation: "BROUILLON", motifRefus: null }) },
            include: INCLUDE_PROPOSITION[type],
        });
        // Ancien fichier remplacé : supprimé du disque
        const champ = type === "documents" ? "fichierUrl" : "imageUrl";
        const ancien = actuel[champ] as string | null | undefined;
        const nouveau = (dto as Record<string, unknown>)[champ];
        if (nouveau !== undefined && ancien && nouveau !== ancien) await this.uploads.supprimer(ancien);
        await this.tracer(
            user,
            type,
            `Modification de ${LIBELLES_PROPOSITION[type].article} « ${element.titre as string} »${republication ? " déjà publiée (retirée du site jusqu'à nouvelle validation)" : ""}`,
            id,
        );
        return this.nettoyer(type, element);
    }

    /** Envoi à la CAPH-CI pour validation (depuis un brouillon ou après un refus). */
    async soumettre(type: string, id: number, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        const a = await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const actuel = await this.modifiable(type, id, user);
        if (type === "events") verifierPeriode(actuel.dateDebut as Date, actuel.dateFin as Date | null);
        // Mise à jour conditionnelle : une double soumission simultanée n'a aucun effet.
        const { count } = await this.modele(type).updateMany({
            where: { id, adherentId: a.id, statutValidation: { in: [...STATUTS_MODIFIABLES] } },
            data: { statutValidation: "EN_ATTENTE", motifRefus: null },
        });
        if (count !== 1) throw new BadRequestException("Cette proposition a déjà été soumise.");
        await this.tracer(user, type, `Soumission de ${LIBELLES_PROPOSITION[type].article} « ${actuel.titre as string} » à la CAPH-CI`, id);

        const oph = a.sigle ?? a.denomination ?? "Une OPH";
        const { module, article } = LIBELLES_PROPOSITION[type];
        // Déjà validée une première fois : l'OPH soumet une nouvelle version d'une publication
        const nouvelleVersion = Boolean(actuel.valideeLe ?? actuel.valideLe);
        this.notifications.service(
            "espace_oph",
            nouvelleVersion
                ? `Publication modifiée à valider : « ${actuel.titre as string} » (${oph})`
                : `Nouvelle proposition à valider : « ${actuel.titre as string} » (${oph})`,
            {
                apercu: nouvelleVersion ? `${oph} a modifié ${article} « ${actuel.titre as string} ».` : `${oph} propose ${article} « ${actuel.titre as string} ».`,
                titre: nouvelleVersion ? "Publication modifiée à valider" : "Nouvelle proposition à valider",
                paragraphes: [
                    nouvelleVersion
                        ? `${oph} a modifié ${article} ci-dessous, que vous aviez déjà validée. Elle est retirée du site et attend votre nouvelle validation dans l'Espace OPH du back-office.`
                        : `${oph} a soumis ${article} ci-dessous. Elle attend votre validation dans l'Espace OPH du back-office avant d'être publiée.`,
                ],
                details: [
                    ["Organisation", a.denomination ?? oph],
                    ["Rubrique", module],
                    ["Titre", actuel.titre as string],
                    ["Soumise par", user.nomComplet],
                ],
                bouton: { libelle: "Ouvrir l'Espace OPH", url: this.notifications.lienBackoffice("/oph") },
            },
            { secours: await this.notifications.personnel([Role.ADMINISTRATEUR_GENERAL, ...VALIDATIONS[type]]) },
        );
        return this.detail(type, id, user);
    }

    async supprimer(type: string, id: number, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        const actuel = await this.modifiable(type, id, user);
        const pieces = (AVEC_PIECES as readonly string[]).includes(type)
            ? await this.prisma.pieceJointe.findMany({ where: { [type === "news" ? "actualiteId" : "projetId"]: id } })
            : [];
        await this.modele(type).delete({ where: { id } });
        for (const url of [actuel.imageUrl, actuel.fichierUrl, ...pieces.map((p) => p.fichierUrl)]) {
            await this.uploads.supprimer(url as string | null | undefined);
        }
        await this.tracer(user, type, `Suppression de ${LIBELLES_PROPOSITION[type].article} « ${actuel.titre as string} »`, id);
    }

    /** Fichier d'un document proposé par l'OPH (quel que soit son statut). */
    async telechargerDocument(id: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        const doc = (await this.trouver("documents", id, user)) as { fichierUrl: string; nomFichier: string };
        this.uploads.envoyer(res, doc.fichierUrl, doc.nomFichier, apercu);
    }

    // ─── Pièces jointes (actualités et projets) ───

    private verifierPieces(type: string): asserts type is TypeAvecPieces {
        if (!(AVEC_PIECES as readonly string[]).includes(type)) throw new NotFoundException("Ce type de proposition n'accepte pas de pièces jointes.");
    }

    async ajouterPiece(type: string, id: number, fichier: Express.Multer.File | undefined, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        this.verifierPieces(type);
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        await this.retirerSiPubliee(type, await this.modifiable(type, id, user, { publiee: true }));
        const lien = type === "news" ? { actualiteId: id } : { projetId: id };
        if ((await this.prisma.pieceJointe.count({ where: lien })) >= 10) throw new BadRequestException("10 pièces jointes maximum.");
        const enregistre = await this.uploads.enregistrer(fichier, true);
        return this.prisma.pieceJointe.create({
            data: { ...lien, nomFichier: enregistre.nomFichier, fichierUrl: enregistre.url, mimeType: enregistre.mimeType, taille: enregistre.taille, ajouteeParId: user.id },
            select: SELECT_PIECE,
        });
    }

    async supprimerPiece(type: string, id: number, pieceId: number, user: UtilisateurConnecte) {
        this.verifierType(type, user);
        this.verifierPieces(type);
        await adherentDuMembre(this.prisma, user, { oph: true, ecriture: true });
        await this.retirerSiPubliee(type, await this.modifiable(type, id, user, { publiee: true }));
        const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, ...(type === "news" ? { actualiteId: id } : { projetId: id }) } });
        if (!piece) throw new NotFoundException("Pièce jointe introuvable.");
        await this.prisma.pieceJointe.delete({ where: { id: pieceId } });
        await this.uploads.supprimer(piece.fichierUrl);
    }

    async telechargerPiece(type: string, id: number, pieceId: number, user: UtilisateurConnecte, res: Response, apercu = false) {
        this.verifierType(type, user);
        this.verifierPieces(type);
        await this.trouver(type, id, user);
        const piece = await this.prisma.pieceJointe.findFirst({ where: { id: pieceId, ...(type === "news" ? { actualiteId: id } : { projetId: id }) } });
        if (!piece) throw new NotFoundException("Pièce jointe introuvable.");
        this.uploads.envoyer(res, piece.fichierUrl, piece.nomFichier, apercu);
    }

    // ─── Interne ───

    /** Proposition de l'OPH du membre (introuvable sinon : on ne révèle pas l'existence des contenus des autres). */
    private async trouver(type: TypeProposition, id: number, user: UtilisateurConnecte) {
        if (!user.adherentId) throw new ForbiddenException("Votre compte n'est rattaché à aucun adhérent.");
        const element = await this.modele(type).findFirst({
            where: { id, adherentId: user.adherentId, soumisParId: { not: null } },
            include: INCLUDE_PROPOSITION[type],
        });
        if (!element) throw new NotFoundException("Proposition introuvable.");
        return element;
    }

    /**
     * Proposition de l'OPH qu'on peut changer. Par défaut (soumission, suppression) : brouillon ou refusée.
     * Avec `publiee` (modification du contenu, pièces jointes) : aussi une publication déjà validée.
     */
    private async modifiable(type: TypeProposition, id: number, user: UtilisateurConnecte, options: { publiee?: boolean } = {}) {
        const element = await this.trouver(type, id, user);
        const permis: readonly string[] = options.publiee ? STATUTS_EDITABLES : STATUTS_MODIFIABLES;
        if (!permis.includes(element.statutValidation as string)) {
            throw new BadRequestException(
                element.statutValidation === "EN_ATTENTE"
                    ? "Cette proposition est en cours de validation par la CAPH-CI : elle ne peut pas être modifiée pendant l'examen."
                    : "Cette publication a été validée : modifiez-la, puis soumettez la nouvelle version à la CAPH-CI.",
            );
        }
        return element;
    }

    /** Changer les pièces jointes d'une publication validée la retire du site jusqu'à la nouvelle validation. */
    private async retirerSiPubliee(type: TypeProposition, element: Record<string, unknown>) {
        if (element.statutValidation !== "VALIDEE") return;
        await this.modele(type).update({ where: { id: element.id as number }, data: { statutValidation: "BROUILLON", motifRefus: null } });
    }

    /** Listes de référence et cohérence des données, selon le type. */
    private async verifier(type: TypeProposition, dto: Donnees, actuel?: Record<string, unknown>) {
        const d = dto as Record<string, unknown>;
        const actuelle = (champ: string) => (actuel?.[champ] as number | null | undefined) ?? undefined;
        const id = (champ: string) => d[champ] as number | null | undefined;
        switch (type) {
            case "news":
                verifierImagePublique(d.imageUrl as string | null | undefined);
                await this.referentiels.verifier(id("categorieId"), "CATEGORIE_ACTUALITE", actuelle("categorieId"));
                await verifierDomaine(this.prisma, id("domaineId"), actuelle("domaineId"));
                break;
            case "projects":
                verifierImagePublique(d.imageUrl as string | null | undefined);
                await this.referentiels.verifier(id("publicCibleId"), "PUBLIC_CIBLE", actuelle("publicCibleId"));
                await this.referentiels.verifier(id("regionId"), "REGION", actuelle("regionId"));
                await verifierDomaine(this.prisma, id("domaineId"), actuelle("domaineId"));
                verifierPeriode((d.dateDebut ?? actuel?.dateDebut) as Date | null, (d.dateFin ?? actuel?.dateFin) as Date | null);
                break;
            case "opportunities":
                await this.referentiels.verifier(id("typeId"), "TYPE_OPPORTUNITE", actuelle("typeId"));
                await this.referentiels.verifier(id("secteurId"), "SECTEUR", actuelle("secteurId"));
                await this.referentiels.verifier(id("regionId"), "REGION", actuelle("regionId"));
                break;
            case "events":
                await this.referentiels.verifier(id("typeId"), "TYPE_EVENEMENT", actuelle("typeId"));
                verifierPeriode((d.dateDebut ?? actuel?.dateDebut) as Date | null, (d.dateFin ?? actuel?.dateFin) as Date | null);
                break;
            case "documents":
                await this.referentiels.verifier(id("categorieId"), "CATEGORIE_DOCUMENT", actuelle("categorieId"));
                verifierFichierPrive(d.fichierUrl as string | undefined);
                if (d.fichierUrl) this.uploads.chemin(d.fichierUrl as string);
                break;
        }
    }

    /** Ne renvoie jamais le chemin d'un fichier privé au front. */
    private nettoyer(type: TypeProposition, element: Record<string, unknown>) {
        if (type !== "documents") return element;
        const { fichierUrl: _fichier, ...reste } = element;
        return reste;
    }

    private tracer(user: UtilisateurConnecte, type: TypeProposition, action: string, id: number) {
        return this.journal.enregistrer({
            userId: user.id,
            utilisateurNom: user.nomComplet,
            module: `Espace membres · ${LIBELLES_PROPOSITION[type].module}`,
            action,
            elementId: id,
        });
    }
}

