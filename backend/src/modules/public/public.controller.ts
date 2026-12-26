import { Controller, Get, Param, ParseIntPipe, Query, Res } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiProduces, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Public } from "../../common/decorators/auth.decorators";
import {
    PublicDocumentsQueryDto,
    PublicEventsQueryDto,
    PublicMediaQueryDto,
    PublicNewsQueryDto,
    PublicOphQueryDto,
    PublicOpportunitiesQueryDto,
    PublicProjectsQueryDto,
} from "./dto/public.dto";
import { PublicitesService } from "../publicites/publicites.service";
import { PublicService } from "./public.service";

@Public()
@Controller("public")
export class PublicController {
    constructor(
        private readonly service: PublicService,
        private readonly publicites: PublicitesService,
    ) {}

    // ─── Site ───

    @ApiTags("Public · Site")
    @ApiOperation({
        summary: "Informations de l'organisation",
        description: "Nom, sigle, slogan, coordonnées, réseaux sociaux et logo (en-tête et pied de page du site).",
    })
    @Get("site")
    site() {
        return this.service.site();
    }

    @ApiTags("Public · Site")
    @ApiOperation({
        summary: "Page d'accueil (un seul appel)",
        description:
            "Chiffres clés, domaines, projets phares, 4 dernières actualités, opportunités ouvertes, nombre de délégations, partenaires, histoires d'impact et expertises du cabinet.",
    })
    @Get("home")
    accueil() {
        return this.service.accueil();
    }

    @ApiTags("Public · Site")
    @ApiOperation({
        summary: "Listes de choix pour les filtres",
        description: "Options actives groupées par liste (REGION, TYPE_HANDICAP, CATEGORIE_ACTUALITE, TYPE_OPPORTUNITE…) et domaines d'intervention.",
    })
    @Get("references")
    references() {
        return this.service.references();
    }

    @ApiTags("Public · Site")
    @ApiOperation({
        summary: "Chiffres clés",
        description: "Indicateurs publics avec leur historique (section « Nos chiffres clés »).",
    })
    @Get("indicators")
    indicateurs() {
        return this.service.indicateurs();
    }

    // ─── Domaines d'intervention ───

    @ApiTags("Public · Domaines d'intervention")
    @ApiOperation({
        summary: "Liste des domaines d'intervention",
        description: "Domaines actifs avec le nombre de projets publiés.",
    })
    @Get("domains")
    domaines() {
        return this.service.domaines();
    }

    @ApiTags("Public · Domaines d'intervention")
    @ApiOperation({
        summary: "Page d'un domaine",
        description: "Présentation du domaine, ses projets publiés et ses dernières actualités.",
    })
    @ApiParam({ name: "slug", example: "education-inclusive" })
    @Get("domains/:slug")
    domaine(@Param("slug") slug: string) {
        return this.service.domaine(slug);
    }

    // ─── OPH ───

    @ApiTags("Public · OPH membres")
    @ApiOperation({
        summary: "Annuaire des OPH membres",
        description:
            "Organisations membres actives, filtrables par région, type de handicap, délégation et domaine. Téléphone, email et adresse ne sont renvoyés que si l'OPH a accepté de les publier (sinon null).",
    })
    @Get("oph")
    ophs(@Query() q: PublicOphQueryDto) {
        return this.service.ophs(q);
    }

    @ApiTags("Public · OPH membres")
    @ApiOperation({
        summary: "Fiche publique d'une OPH",
        description: "Présentation, types de handicap, délégation, coordonnées autorisées, actualités et projets publiés de l'OPH.",
    })
    @Get("oph/:id")
    oph(@Param("id", ParseIntPipe) id: number) {
        return this.service.oph(id);
    }

    // ─── Délégations ───

    @ApiTags("Public · Délégations")
    @ApiOperation({
        summary: "Délégations régionales (carte)",
        description: "Toutes les délégations actives avec région, responsable, contacts, coordonnées GPS (latitude/longitude) et OPH à laquelle appartient chaque délégation.",
    })
    @Get("delegations")
    delegations() {
        return this.service.delegations();
    }

    @ApiTags("Public · Délégations")
    @ApiOperation({
        summary: "Page d'une délégation",
        description: "Coordonnées, OPH membres rattachées, actualités locales, événements à venir et projets de la région.",
    })
    @Get("delegations/:id")
    delegation(@Param("id", ParseIntPipe) id: number) {
        return this.service.delegation(id);
    }

    // ─── Publicités (popup d'accueil) ───

    @ApiTags("Public · Publicités")
    @ApiOperation({
        summary: "Publicités à afficher en popup",
        description:
            "À appeler à l'arrivée du visiteur. Renvoie un tableau (éventuellement vide) des publicités publiées dont la période d'affichage est en cours, triées par `ordre` : afficher la première, ou les enchaîner. " +
            "`type` = IMAGE_TEXTE : image + bandeau `texte` en dessous ; IMAGE_SEULE : image uniquement (`texte` = null). " +
            "Si `lienUrl` est renseigné, l'annonce est cliquable (`libelleLien` = libellé accessible). Le popup se ferme par une croix. " +
            "`updatedAt` change quand l'annonce est modifiée : pratique pour mémoriser côté navigateur qu'un visiteur l'a déjà fermée. `imageUrl` est relatif à l'hôte de l'API.",
    })
    @Get("popups")
    popups() {
        return this.publicites.popupsActifs();
    }

    // ─── Actualités ───

    @ApiTags("Public · Actualités")
    @ApiOperation({
        summary: "Liste des actualités publiées",
        description: "Paginée, filtrable par catégorie, domaine, délégation et mot-clé (q). Inclut les actualités programmées dont la date est passée.",
    })
    @Get("news")
    actualites(@Query() q: PublicNewsQueryDto) {
        return this.service.actualites(q);
    }

    @ApiTags("Public · Actualités")
    @ApiOperation({
        summary: "Article complet",
        description: "Contenu de l'actualité. Incrémente le compteur de vues.",
    })
    @Get("news/:slug")
    actualite(@Param("slug") slug: string) {
        return this.service.actualite(slug);
    }

    // ─── Projets ───

    @ApiTags("Public · Projets")
    @ApiOperation({
        summary: "Liste des projets publiés",
        description: "Filtres : domaine, région, année, public cible, partenaire, état (EN_COURS, TERMINE…) et mot-clé.",
    })
    @Get("projects")
    projets(@Query() q: PublicProjectsQueryDto) {
        return this.service.projets(q);
    }

    @ApiTags("Public · Projets")
    @ApiOperation({
        summary: "Fiche projet complète",
        description:
            "Présentation, objectifs, bénéficiaires, zone, durée, activités, résultats, partenaires, médias, documents publics, actualités liées et témoignages.",
    })
    @Get("projects/:slug")
    projet(@Param("slug") slug: string) {
        return this.service.projet(slug);
    }

    // ─── Opportunités ───

    @ApiTags("Public · Opportunités")
    @ApiOperation({
        summary: "Opportunités publiques",
        description:
            "Emplois, stages, formations, bourses, appels à projets… Les opportunités réservées aux membres sont exclues. Par défaut, seules celles encore ouvertes.",
    })
    @Get("opportunities")
    opportunites(@Query() q: PublicOpportunitiesQueryDto) {
        return this.service.opportunites(q);
    }

    @ApiTags("Public · Opportunités")
    @ApiOperation({
        summary: "Détail d'une opportunité",
        description: "Description, date limite, lien de candidature et contact.",
    })
    @Get("opportunities/:slug")
    opportunite(@Param("slug") slug: string) {
        return this.service.opportunite(slug);
    }

    // ─── Agenda ───

    @ApiTags("Public · Agenda")
    @ApiOperation({
        summary: "Agenda des événements",
        description: "Événements publiés sur une période (par défaut : aujourd'hui → +90 jours), filtrables par type et mot-clé (q). `periode=toutes` renvoie tous les événements publiés, sans limite de période. Chaque événement inclut `contact` (facultatif).",
    })
    @Get("events")
    evenements(@Query() q: PublicEventsQueryDto) {
        return this.service.evenements(q);
    }

    @ApiTags("Public · Agenda")
    @ApiOperation({
        summary: "Détail d'un événement",
        description: "Lieu, contact, horaires, description, inscription ouverte et nombre d'inscrits.",
    })
    @Get("events/:slug")
    evenement(@Param("slug") slug: string) {
        return this.service.evenement(slug);
    }

    // ─── Valorisation ───

    @ApiTags("Public · Partenaires & impact")
    @ApiOperation({
        summary: "Partenaires affichés sur le site",
        description: "Partenaires actifs marqués « visibles sur l'accueil », avec logo et site web.",
    })
    @Get("partners")
    partenaires() {
        return this.service.partenaires();
    }

    @ApiTags("Public · Partenaires & impact")
    @ApiOperation({
        summary: "Histoires d'impact",
        description: "Témoignages publiés, avec le projet associé.",
    })
    @Get("impact-stories")
    histoires() {
        return this.service.histoires();
    }

    // ─── Ressources ───

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Documents publics",
        description:
            "Rapports, guides, textes de référence… Filtres : catégorie, année, mot-clé. Chaque document porte `previsualisable` (true pour les PDF et images), `previewUrl` (lien d'aperçu, null si non prévisualisable) et `downloadUrl`. Les chemins sont relatifs à l'hôte de l'API.",
    })
    @Get("documents")
    documents(@Query() q: PublicDocumentsQueryDto) {
        return this.service.documents(q);
    }

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Prévisualiser un document public",
        description:
            "Affiche le document dans le navigateur (en-tête `Content-Disposition: inline`) sans incrémenter le compteur de téléchargements. Réservé aux PDF et images (jpg, png, webp) : à intégrer dans une `<iframe>` ou une balise `<img>` à partir de `previewUrl`. Les origines front déclarées côté serveur (SITE_URL, ESPACE_MEMBRES_URL, BACKOFFICE_URL) sont autorisées à l'afficher dans une iframe.",
    })
    @ApiProduces("application/pdf", "image/jpeg", "image/png", "image/webp")
    @ApiResponse({ status: 200, description: "Fichier affiché en ligne." })
    @ApiResponse({ status: 404, description: "Document introuvable ou non public." })
    @ApiResponse({ status: 415, description: "Format non prévisualisable (Word, Excel…) : utiliser /download." })
    @ApiParam({ name: "id", example: 1 })
    @Get("documents/:id/preview")
    previsualiser(@Param("id", ParseIntPipe) id: number, @Res() res: Response) {
        return this.service.previsualiserDocument(id, res);
    }

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Télécharger un document public",
        description: "Renvoie le fichier et incrémente le compteur de téléchargements.",
    })
    @ApiParam({ name: "id", example: 1 })
    @Get("documents/:id/download")
    telecharger(@Param("id", ParseIntPipe) id: number, @Res() res: Response) {
        return this.service.telechargerDocument(id, res);
    }

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Galeries de la médiathèque",
        description: "Albums publiés avec leur couverture et leur nombre de médias.",
    })
    @Get("albums")
    albums() {
        return this.service.albums();
    }

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Contenu d'une galerie",
        description: "Photos et vidéos de l'album, avec textes alternatifs, légendes et sous-titres.",
    })
    @Get("albums/:slug")
    album(@Param("slug") slug: string) {
        return this.service.album(slug);
    }

    @ApiTags("Public · Ressources")
    @ApiOperation({
        summary: "Médiathèque (tous les médias)",
        description: "Photos, vidéos et audios des galeries et projets publiés. Filtre par type.",
    })
    @Get("media")
    medias(@Query() q: PublicMediaQueryDto) {
        return this.service.medias(q);
    }

    // ─── Cabinet ───

    @ApiTags("Public · Cabinet de conseil")
    @ApiOperation({
        summary: "Cabinet de conseil et formation",
        description: "Informations du cabinet (infos), services actifs (expertises), formations publiées, catalogue le plus récent (catalogue) et tous les catalogues publiés (catalogues).",
    })
    @Get("consulting")
    cabinet() {
        return this.service.cabinet();
    }
}
