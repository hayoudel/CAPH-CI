import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Response } from "express";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { PrismaService } from "../../prisma/prisma.service";
import { UploadsService } from "../uploads/uploads.service";
import {
    PublicDocumentsQueryDto,
    PublicEventsQueryDto,
    PublicMediaQueryDto,
    PublicNewsQueryDto,
    PublicOphQueryDto,
    PublicOpportunitiesQueryDto,
    PublicProjectsQueryDto,
} from "./dto/public.dto";
import { ophPublique, PUB, SELECT_OPH } from "./public.selects";

/** Clés de l'organisation affichées sur le site. */
const CLES_SITE = ["nom", "sigle", "slogan", "email", "telephone", "adresse", "whatsapp", "facebook", "twitter", "linkedin", "youtube", "logoUrl"];

@Injectable()
export class PublicService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly uploads: UploadsService,
    ) {}

    // ─── Règles de publication ───

    /** Actualité visible : validée et publiée, ou programmée dont la date est passée. */
    private actualitePubliee(): Prisma.ActualiteWhereInput {
        return {
            statutValidation: "VALIDEE",
            OR: [{ statut: "PUBLIEE" }, { statut: "PLANIFIEE", datePlanifiee: { lte: new Date() } }],
        };
    }
    private readonly projetPublie: Prisma.ProjetWhereInput = {
        statutValidation: "VALIDEE",
        statutPublication: "PUBLIEE",
    };
    /** Les opportunités « réservées aux membres » ne sont visibles que dans l'espace membres. */
    private readonly opportunitePubliee: Prisma.OpportuniteWhereInput = {
        statutValidation: "VALIDEE",
        statut: "PUBLIEE",
        reserveeMembres: false,
    };
    private readonly evenementPublie: Prisma.EvenementWhereInput = {
        statutValidation: "VALIDEE",
        statut: "PUBLIEE",
    };
    private readonly ophVisible: Prisma.AdherentWhereInput = {
        type: "PERSONNE_MORALE",
        statut: "ACTIF",
    };

    // ─── Site ───

    async site() {
        const p = await this.prisma.parametre.findUnique({
            where: { cle: "organisation" },
        });
        const org = (p?.valeur ?? {}) as Record<string, string>;
        if (!org.adresse && org.siege) org.adresse = org.siege;
        return Object.fromEntries(CLES_SITE.map((k) => [k, org[k] || null]));
    }

    /** Listes de choix actives (filtres du site) et domaines d'intervention. */
    async references() {
        const [options, domaines] = await Promise.all([
            this.prisma.referentiel.findMany({
                where: { actif: true },
                select: { id: true, liste: true, libelle: true },
                orderBy: [{ ordre: "asc" }, { libelle: "asc" }],
            }),
            this.prisma.domaineIntervention.findMany({
                where: { actif: true },
                select: PUB.domaine.select,
                orderBy: { ordre: "asc" },
            }),
        ]);
        const listes: Record<string, { id: number; libelle: string }[]> = {};
        for (const o of options) (listes[o.liste] ??= []).push({ id: o.id, libelle: o.libelle });
        return { ...listes, DOMAINE_INTERVENTION: domaines };
    }

    /** Données de la page d'accueil en un seul appel. */
    async accueil() {
        const maintenant = new Date();
        const [site, chiffres, domaines, projetsPhares, actualites, opportunites, delegations, partenaires, histoires, expertises] = await Promise.all([
            this.site(),
            this.indicateurs(),
            this.domaines(),
            this.prisma.projet.findMany({
                where: { ...this.projetPublie, misEnAvant: true },
                select: PUB.projetCarte,
                orderBy: { updatedAt: "desc" },
                take: 4,
            }),
            this.prisma.actualite.findMany({
                where: this.actualitePubliee(),
                select: PUB.actualiteCarte,
                orderBy: { datePublication: { sort: "desc", nulls: "last" } },
                take: 4,
            }),
            this.prisma.opportunite.findMany({
                where: {
                    ...this.opportunitePubliee,
                    OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }],
                },
                select: PUB.opportuniteCarte,
                orderBy: [{ dateLimite: { sort: "asc", nulls: "last" } }],
                take: 6,
            }),
            this.prisma.delegation.count({ where: { statut: { not: "INACTIVE" } } }),
            this.partenaires(),
            this.histoires(3),
            this.prisma.cabinetExpertise.findMany({
                where: { actif: true },
                select: { id: true, slug: true, titre: true, icone: true },
                orderBy: { ordre: "asc" },
            }),
        ]);
        return {
            site,
            chiffres,
            domaines,
            projetsPhares,
            actualites,
            opportunites,
            delegations,
            partenaires,
            histoires,
            cabinet: { expertises },
        };
    }

    // ─── Domaines d'intervention ───

    async domaines() {
        const domaines = await this.prisma.domaineIntervention.findMany({
            where: { actif: true },
            select: {
                ...PUB.domaine.select,
                resume: true,
                contenu: true,
                _count: { select: { projets: { where: this.projetPublie } } },
            },
            orderBy: { ordre: "asc" },
        });
        return domaines.map(({ _count, ...d }) => ({
            ...d,
            nombreProjets: _count.projets,
        }));
    }

    async domaine(slug: string) {
        const d = await this.prisma.domaineIntervention.findFirst({
            where: { slug, actif: true },
            select: { ...PUB.domaine.select, resume: true, contenu: true },
        });
        if (!d) throw new NotFoundException("Domaine introuvable.");
        const [projets, actualites] = await Promise.all([
            this.prisma.projet.findMany({
                where: { ...this.projetPublie, domaineId: d.id },
                select: PUB.projetCarte,
                orderBy: { dateDebut: { sort: "desc", nulls: "last" } },
                take: 12,
            }),
            this.prisma.actualite.findMany({
                where: { ...this.actualitePubliee(), domaineId: d.id },
                select: PUB.actualiteCarte,
                orderBy: { datePublication: "desc" },
                take: 6,
            }),
        ]);
        return { ...d, projets, actualites };
    }

    // ─── Annuaire des OPH ───

    async ophs(q: PublicOphQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.AdherentWhereInput = {
            ...this.ophVisible,
            regionId: q.regionId,
            delegationsOph: q.delegationId ? { some: { id: q.delegationId } } : undefined,
            typesHandicap: q.typeHandicapId ? { some: { typeHandicapId: q.typeHandicapId } } : undefined,
            domaineZoneIntervention: q.domaine ? { contains: q.domaine, mode: "insensitive" } : undefined,
            OR: recherche(q.q, ["denomination", "sigle", "ville"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.adherent.findMany({
                where,
                select: SELECT_OPH,
                orderBy: { denomination: "asc" },
                skip,
                take,
            }),
            this.prisma.adherent.count({ where }),
        ]);
        return resultat(items.map(ophPublique), total, page, limit);
    }

    async oph(id: number) {
        const o = await this.prisma.adherent.findFirst({
            where: { ...this.ophVisible, id },
            select: SELECT_OPH,
        });
        if (!o) throw new NotFoundException("Organisation introuvable.");
        const [actualites, projets] = await Promise.all([
            this.prisma.actualite.findMany({
                where: { ...this.actualitePubliee(), adherentId: id },
                select: PUB.actualiteCarte,
                orderBy: { datePublication: "desc" },
                take: 6,
            }),
            this.prisma.projet.findMany({
                where: { ...this.projetPublie, adherentId: id },
                select: PUB.projetCarte,
                take: 6,
            }),
        ]);
        return { ...ophPublique(o), actualites, projets };
    }

    // ─── Délégations ───

    /** Toutes les délégations (carte interactive) : coordonnées GPS et OPH propriétaire. */
    async delegations() {
        const ds = await this.prisma.delegation.findMany({
            where: { statut: { not: "INACTIVE" } },
            select: {
                ...PUB.delegation,
                oph: { select: { id: true, denomination: true, sigle: true, statut: true } },
            },
            orderBy: { nom: "asc" },
        });
        // L'OPH propriétaire n'est affichée que si elle est active (comme dans l'annuaire public)
        return ds.map(({ latitude, longitude, oph, ...d }) => ({
            ...d,
            oph: oph && oph.statut === "ACTIF" ? { id: oph.id, denomination: oph.denomination, sigle: oph.sigle } : null,
            latitude: latitude && Number(latitude),
            longitude: longitude && Number(longitude),
        }));
    }

    async delegation(id: number) {
        const d = await this.prisma.delegation.findFirst({
            where: { id, statut: { not: "INACTIVE" } },
            select: { ...PUB.delegation, regionId: true },
        });
        if (!d) throw new NotFoundException("Délégation introuvable.");
        const { regionId, latitude, longitude, ...reste } = d;
        const [organisations, actualites, evenements, projets] = await Promise.all([
            this.prisma.adherent.findMany({
                where: { ...this.ophVisible, delegationsOph: { some: { id } } },
                select: SELECT_OPH,
                orderBy: { denomination: "asc" },
            }),
            this.prisma.actualite.findMany({
                where: { ...this.actualitePubliee(), delegationId: id },
                select: PUB.actualiteCarte,
                orderBy: { datePublication: "desc" },
                take: 6,
            }),
            this.prisma.evenement.findMany({
                where: {
                    ...this.evenementPublie,
                    delegationId: id,
                    dateDebut: { gte: new Date() },
                },
                select: PUB.evenement,
                orderBy: { dateDebut: "asc" },
                take: 6,
            }),
            regionId
                ? this.prisma.projet.findMany({
                      where: { ...this.projetPublie, regionId },
                      select: PUB.projetCarte,
                      take: 6,
                  })
                : Promise.resolve([]),
        ]);
        return {
            ...reste,
            latitude: latitude && Number(latitude),
            longitude: longitude && Number(longitude),
            organisations: organisations.map(ophPublique),
            actualites,
            evenements,
            projets,
        };
    }

    // ─── Actualités ───

    async actualites(q: PublicNewsQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.ActualiteWhereInput = {
            AND: [this.actualitePubliee(), { OR: recherche(q.q, ["titre", "resume"]) }],
            categorieId: q.categorieId,
            domaineId: q.domaineId,
            delegationId: q.delegationId,
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.actualite.findMany({
                where,
                select: PUB.actualiteCarte,
                orderBy: { datePublication: { sort: "desc", nulls: "last" } },
                skip,
                take,
            }),
            this.prisma.actualite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async actualite(slug: string) {
        const a = await this.prisma.actualite.findFirst({
            where: { ...this.actualitePubliee(), slug },
            select: {
                ...PUB.actualiteCarte,
                contenu: true,
                projet: { select: { id: true, slug: true, titre: true } },
            },
        });
        if (!a) throw new NotFoundException("Actualité introuvable.");
        await this.prisma.actualite.update({
            where: { slug },
            data: { vues: { increment: 1 } },
        });
        return a;
    }

    // ─── Projets ───

    async projets(q: PublicProjectsQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.ProjetWhereInput = {
            ...this.projetPublie,
            domaineId: q.domaineId,
            regionId: q.regionId,
            publicCibleId: q.publicCibleId,
            statut: q.statut,
            partenaires: q.partenaireId ? { some: { partenaireId: q.partenaireId } } : undefined,
            AND: [
                ...(q.annee
                    ? [
                          {
                              OR: [{ dateDebut: null }, { dateDebut: { lte: new Date(`${q.annee}-12-31`) } }],
                          },
                          {
                              OR: [{ dateFin: null }, { dateFin: { gte: new Date(`${q.annee}-01-01`) } }],
                          },
                      ]
                    : []),
                { OR: recherche(q.q, ["titre", "resume", "zone"]) },
            ],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.projet.findMany({
                where,
                select: PUB.projetCarte,
                orderBy: [{ misEnAvant: "desc" }, { dateDebut: { sort: "desc", nulls: "last" } }],
                skip,
                take,
            }),
            this.prisma.projet.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    /** Fiche complète : présentation, objectifs, bénéficiaires, zone, durée, activités, résultats, partenaires, médias, documents, actualités. */
    async projet(slug: string) {
        const p = await this.prisma.projet.findFirst({
            where: { ...this.projetPublie, slug },
            select: {
                ...PUB.projetCarte,
                presentation: true,
                objectifs: true,
                activites: true,
                resultats: true,
                budget: true,
                medias: { select: PUB.media, orderBy: { ordre: "asc" } },
                documents: {
                    where: { visibilite: "PUBLIC", statut: "PUBLIEE" },
                    select: PUB.document,
                },
                actualites: {
                    where: this.actualitePubliee(),
                    select: PUB.actualiteCarte,
                    orderBy: { datePublication: "desc" },
                },
                histoiresImpact: {
                    where: { statut: "PUBLIEE" },
                    select: {
                        id: true,
                        titre: true,
                        nomTemoin: true,
                        fonctionTemoin: true,
                        recit: true,
                        photoUrl: true,
                        texteAlternatif: true,
                    },
                },
            },
        });
        if (!p) throw new NotFoundException("Projet introuvable.");
        return p;
    }

    // ─── Opportunités ───

    async opportunites(q: PublicOpportunitiesQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const maintenant = new Date();
        const echeance: Prisma.OpportuniteWhereInput =
            q.echeance === "toutes"
                ? {}
                : q.echeance === "bientot"
                  ? {
                        dateLimite: {
                            gte: maintenant,
                            lte: new Date(Date.now() + 7 * 86_400_000),
                        },
                    }
                  : { OR: [{ dateLimite: null }, { dateLimite: { gte: maintenant } }] };
        const where: Prisma.OpportuniteWhereInput = {
            ...this.opportunitePubliee,
            typeId: q.typeId,
            secteurId: q.secteurId,
            regionId: q.regionId,
            AND: [echeance, { OR: recherche(q.q, ["titre", "organisme", "description"]) }],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.opportunite.findMany({
                where,
                select: PUB.opportuniteCarte,
                orderBy: [{ dateLimite: { sort: "asc", nulls: "last" } }, { datePublication: "desc" }],
                skip,
                take,
            }),
            this.prisma.opportunite.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    async opportunite(slug: string) {
        const o = await this.prisma.opportunite.findFirst({
            where: { ...this.opportunitePubliee, slug },
            select: {
                ...PUB.opportuniteCarte,
                description: true,
                lienCandidature: true,
                contactEmail: true,
            },
        });
        if (!o) throw new NotFoundException("Opportunité introuvable.");
        return o;
    }

    // ─── Agenda ───

    evenements(q: PublicEventsQueryDto) {
        const toutes = q.periode === "toutes";
        const du = q.du ? new Date(q.du) : new Date(new Date().setHours(0, 0, 0, 0));
        const au = q.au ? new Date(q.au) : new Date(du.getTime() + 90 * 86_400_000);
        return this.prisma.evenement.findMany({
            where: {
                ...this.evenementPublie,
                typeId: q.typeId,
                ...(q.q?.trim() ? { AND: [{ OR: recherche(q.q, ["titre", "lieu", "description"]) }] } : {}),
                ...(toutes
                    ? {}
                    : {
                          dateDebut: { lt: au },
                          OR: [{ dateFin: { gte: du } }, { dateFin: null, dateDebut: { gte: du } }],
                      }),
            },
            select: PUB.evenement,
            orderBy: { dateDebut: "asc" },
            ...(toutes ? {} : { take: 300 }),
        });
    }

    async evenement(slug: string) {
        const e = await this.prisma.evenement.findFirst({
            where: { ...this.evenementPublie, slug },
            select: PUB.evenement,
        });
        if (!e) throw new NotFoundException("Événement introuvable.");
        return e;
    }

    // ─── Valorisation ───

    histoires(limite?: number) {
        return this.prisma.histoireImpact.findMany({
            where: { statut: "PUBLIEE" },
            select: {
                id: true,
                titre: true,
                nomTemoin: true,
                fonctionTemoin: true,
                recit: true,
                photoUrl: true,
                texteAlternatif: true,
                projet: { select: { slug: true, titre: true } },
            },
            orderBy: [{ ordre: "asc" }, { createdAt: "desc" }],
            take: limite,
        });
    }

    partenaires() {
        return this.prisma.partenaire.findMany({
            where: { actif: true, visibleAccueil: true },
            select: {
                id: true,
                nom: true,
                sigle: true,
                logoUrl: true,
                siteWeb: true,
                pays: true,
                description: true,
                type: PUB.option,
            },
            orderBy: [{ ordre: "asc" }, { nom: "asc" }],
        });
    }

    async indicateurs() {
        const items = await this.prisma.indicateur.findMany({
            where: { public: true },
            select: {
                id: true,
                code: true,
                libelle: true,
                valeur: true,
                prefixe: true,
                unite: true,
                description: true,
                icone: true,
                couleur: true,
                historique: {
                    select: { periode: true, valeur: true },
                    orderBy: { createdAt: "asc" },
                },
            },
            orderBy: { ordre: "asc" },
        });
        return items.map((i) => ({
            ...i,
            valeur: Number(i.valeur),
            historique: i.historique.map((h) => ({
                periode: h.periode,
                valeur: Number(h.valeur),
            })),
        }));
    }

    // ─── Ressources ───

    async documents(q: PublicDocumentsQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DocumentWhereInput = {
            visibilite: "PUBLIC",
            statut: "PUBLIEE",
            statutValidation: "VALIDEE",
            categorieId: q.categorieId,
            annee: q.annee,
            OR: recherche(q.q, ["titre", "description"]),
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.document.findMany({
                where,
                select: PUB.document,
                orderBy: { updatedAt: "desc" },
                skip,
                take,
            }),
            this.prisma.document.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }
async previsualiserDocument(id: number, res: Response) {
    const doc = await this.prisma.document.findFirst({
        where: {
            id,
            visibilite: "PUBLIC",
            statut: "PUBLIEE",
            statutValidation: "VALIDEE",
        },
    });

    if (!doc) {
        throw new NotFoundException("Document introuvable.");
    }

    const chemin = this.uploads.chemin(doc.fichierUrl);

    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader(
        "Content-Disposition",
        `inline; filename*=UTF-8''${encodeURIComponent(doc.nomFichier)}`,
    );

    return res.sendFile(chemin);
}
    async telechargerDocument(id: number, res: Response) {
        const doc = await this.prisma.document.findFirst({
            where: { id, visibilite: "PUBLIC", statut: "PUBLIEE", statutValidation: "VALIDEE" },
        });
        if (!doc) throw new NotFoundException("Document introuvable.");
        await this.prisma.document.update({
            where: { id },
            data: { telechargements: { increment: 1 } },
        });
        res.download(this.uploads.chemin(doc.fichierUrl), doc.nomFichier);
    }

    albums() {
        return this.prisma.album.findMany({
            where: { statut: "PUBLIEE" },
            select: {
                id: true,
                slug: true,
                titre: true,
                description: true,
                couvertureUrl: true,
                date: true,
                _count: { select: { medias: true } },
            },
            orderBy: [{ date: { sort: "desc", nulls: "last" } }],
        });
    }

    async album(slug: string) {
        const a = await this.prisma.album.findFirst({
            where: { slug, statut: "PUBLIEE" },
            select: {
                id: true,
                slug: true,
                titre: true,
                description: true,
                couvertureUrl: true,
                date: true,
                medias: { select: PUB.media, orderBy: { ordre: "asc" } },
            },
        });
        if (!a) throw new NotFoundException("Galerie introuvable.");
        return a;
    }

    async medias(q: PublicMediaQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        // Médias d'une galerie publiée, rattachés à un projet publié, ou publiés seuls (sans galerie ni projet)
        const where: Prisma.MediaWhereInput = {
            type: q.type,
            OR: [{ album: { statut: "PUBLIEE" } }, { projet: this.projetPublie }, { albumId: null, projetId: null }],
            AND: [{ OR: recherche(q.q, ["titre", "legende"]) }],
        };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.media.findMany({
                where,
                select: PUB.media,
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            this.prisma.media.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    // ─── Cabinet de Conseil ───

    async cabinet() {
        const [expertises, formations, catalogues, infos] = await Promise.all([
            this.prisma.cabinetExpertise.findMany({
                where: { actif: true },
                select: {
                    id: true,
                    slug: true,
                    titre: true,
                    description: true,
                    icone: true,
                },
                orderBy: { ordre: "asc" },
            }),
            this.prisma.cabinetFormation.findMany({
                where: { statut: "PUBLIEE" },
                select: {
                    id: true,
                    slug: true,
                    titre: true,
                    description: true,
                    duree: true,
                    publicVise: true,
                    modalite: true,
                    prix: true,
                    dateSession: true,
                    lieu: true,
                    inscriptionOuverte: true,
                    expertise: { select: { slug: true, titre: true } },
                },
                orderBy: { dateSession: { sort: "asc", nulls: "last" } },
            }),
            this.prisma.document.findMany({
                where: {
                    visibilite: "PUBLIC",
                    statut: "PUBLIEE",
                    categorie: { libelle: "Catalogues et brochures" },
                },
                select: PUB.document,
                orderBy: { updatedAt: "desc" },
            }),
            this.prisma.parametre.findUnique({ where: { cle: "cabinet" } }),
        ]);
        // « catalogue » (le plus récent) est conservé pour les clients existants
        return { infos: infos?.valeur ?? {}, expertises, formations, catalogue: catalogues[0] ?? null, catalogues };
    }
}
