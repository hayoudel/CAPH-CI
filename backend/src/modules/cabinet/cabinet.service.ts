import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { UtilisateurConnecte } from "../../common/decorators/auth.decorators";
import { paginer, recherche, resultat } from "../../common/utils/pagination";
import { reference, slugUnique } from "../../common/utils/slug";
import { PrismaService } from "../../prisma/prisma.service";
import { ActivityLogService } from "../activity-log/activity-log.service";
import {
    CabinetInfosDto, DevisDto, DevisQueryDto, DevisTraitementDto, ExpertiseDto, ExpertiseMajDto,
    FormationDto, FormationMajDto, FormationQueryDto, InscriptionFormationDto,
} from "./dto/cabinet.dto";

/** Clé du Paramètre qui contient les informations du cabinet affichées sur le site. */
export const CLE_CABINET = "cabinet";
/** Catégorie de document utilisée comme catalogue du cabinet (déjà lue par /public/consulting). */
export const CATEGORIE_CATALOGUE = "Catalogues et brochures";

const INCLUDE_FORMATION = { expertise: { select: { id: true, titre: true } }, _count: { select: { inscriptions: true } } } satisfies Prisma.CabinetFormationInclude;
const INCLUDE_DEVIS = { expertise: { select: { id: true, titre: true } }, traiteePar: { select: { id: true, nom: true, prenoms: true } } } satisfies Prisma.DemandeDevisInclude;

@Injectable()
export class CabinetService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly journal: ActivityLogService,
    ) {}

    // ─── Services (expertises) ───

    expertises() {
        return this.prisma.cabinetExpertise.findMany({
            include: { _count: { select: { formations: true, devis: true } } },
            orderBy: [{ ordre: "asc" }, { titre: "asc" }],
        });
    }

    async creerExpertise(dto: ExpertiseDto, user: UtilisateurConnecte) {
        const titre = dto.titre.trim();
        await this.doublonExpertise(titre);
        const dernier = await this.prisma.cabinetExpertise.aggregate({ _max: { ordre: true } });
        const slug = await slugUnique(titre, async (s) => !!(await this.prisma.cabinetExpertise.findUnique({ where: { slug: s } })));
        const e = await this.prisma.cabinetExpertise.create({ data: { ...dto, titre, slug, ordre: dto.ordre ?? (dernier._max.ordre ?? 0) + 1 } });
        await this.tracer(user, `Ajout du service « ${titre} »`, e.id);
        return e;
    }

    async modifierExpertise(id: number, dto: ExpertiseMajDto, user: UtilisateurConnecte) {
        const titre = dto.titre?.trim();
        if (titre) await this.doublonExpertise(titre, id);
        const e = await this.prisma.cabinetExpertise.update({ where: { id }, data: { ...dto, ...(titre ? { titre } : {}) } });
        await this.tracer(user, `Modification du service « ${e.titre} »`, id);
        return e;
    }

    async activerExpertise(id: number, actif: boolean, user: UtilisateurConnecte) {
        const e = await this.prisma.cabinetExpertise.update({ where: { id }, data: { actif } });
        await this.tracer(user, `${actif ? "Réactivation" : "Archivage"} du service « ${e.titre} »`, id);
        return e;
    }

    async supprimerExpertise(id: number, user: UtilisateurConnecte) {
        const e = await this.prisma.cabinetExpertise.findUniqueOrThrow({ where: { id }, include: { _count: { select: { formations: true, devis: true } } } });
        const { formations, devis } = e._count;
        if (formations + devis > 0) {
            throw new BadRequestException(`Ce service est lié à ${formations} formation(s) et ${devis} devis : archivez-le plutôt que de le supprimer.`);
        }
        await this.prisma.cabinetExpertise.delete({ where: { id } });
        await this.tracer(user, `Suppression du service « ${e.titre} »`, id);
    }

    private async doublonExpertise(titre: string, saufId?: number) {
        const existant = await this.prisma.cabinetExpertise.findFirst({ where: { titre: { equals: titre, mode: "insensitive" }, NOT: saufId ? { id: saufId } : undefined } });
        if (existant) throw new BadRequestException(`Le service « ${titre} » existe déjà.`);
    }

    // ─── Formations ───

    async formations(q: FormationQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.CabinetFormationWhereInput = { statut: q.statut, expertiseId: q.expertiseId, OR: recherche(q.q, ["titre", "description", "lieu"]) };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.cabinetFormation.findMany({ where, include: INCLUDE_FORMATION, orderBy: [{ dateSession: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }], skip, take }),
            this.prisma.cabinetFormation.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    formation(id: number) {
        return this.prisma.cabinetFormation.findUniqueOrThrow({ where: { id }, include: INCLUDE_FORMATION });
    }

    async creerFormation(dto: FormationDto, user: UtilisateurConnecte) {
        const titre = dto.titre.trim();
        const slug = await slugUnique(titre, async (s) => !!(await this.prisma.cabinetFormation.findUnique({ where: { slug: s } })));
        const f = await this.prisma.cabinetFormation.create({ data: { ...dto, titre, slug }, include: INCLUDE_FORMATION });
        await this.tracer(user, `Ajout de la formation « ${titre} »`, f.id);
        return f;
    }

    async modifierFormation(id: number, dto: FormationMajDto, user: UtilisateurConnecte) {
        const f = await this.prisma.cabinetFormation.update({ where: { id }, data: { ...dto, ...(dto.titre ? { titre: dto.titre.trim() } : {}) }, include: INCLUDE_FORMATION });
        await this.tracer(user, `Modification de la formation « ${f.titre} »`, id);
        return f;
    }

    async supprimerFormation(id: number, user: UtilisateurConnecte) {
        const f = await this.prisma.cabinetFormation.findUniqueOrThrow({ where: { id }, include: { _count: { select: { inscriptions: true } } } });
        if (f._count.inscriptions > 0) {
            throw new BadRequestException(`Cette formation a ${f._count.inscriptions} inscription(s) : archivez-la plutôt que de la supprimer.`);
        }
        await this.prisma.cabinetFormation.delete({ where: { id } });
        await this.tracer(user, `Suppression de la formation « ${f.titre} »`, id);
    }

    // ─── Devis ───

    async devis(q: DevisQueryDto) {
        const { skip, take, page, limit } = paginer(q);
        const where: Prisma.DemandeDevisWhereInput = { statut: q.statut, OR: recherche(q.q, ["reference", "organisation", "nomContact", "email", "telephone"]) };
        const [items, total] = await this.prisma.$transaction([
            this.prisma.demandeDevis.findMany({ where, include: INCLUDE_DEVIS, orderBy: { createdAt: "desc" }, skip, take }),
            this.prisma.demandeDevis.count({ where }),
        ]);
        return resultat(items, total, page, limit);
    }

    unDevis(id: number) {
        return this.prisma.demandeDevis.findUniqueOrThrow({ where: { id }, include: INCLUDE_DEVIS });
    }

    /** Création : depuis le site (user absent) ou saisie manuelle au back-office (ex. demande reçue par téléphone). */
    async creerDevis(dto: DevisDto, user?: UtilisateurConnecte) {
        if (dto.expertiseId) {
            const e = await this.prisma.cabinetExpertise.findFirst({ where: { id: dto.expertiseId, actif: true } });
            if (!e) throw new BadRequestException("Service inconnu ou archivé.");
        }
        const d = await this.prisma.demandeDevis.create({ data: { ...dto, reference: reference("DEV") }, include: INCLUDE_DEVIS });
        if (user) await this.tracer(user, `Saisie de la demande de devis ${d.reference} (${d.organisation})`, d.id);
        else await this.journal.enregistrer({ utilisateurNom: d.nomContact, module: "Cabinet de conseil", action: `Demande de devis ${d.reference} reçue depuis le site`, elementId: d.id });
        return d;
    }

    async traiterDevis(id: number, dto: DevisTraitementDto, user: UtilisateurConnecte) {
        const d = await this.prisma.demandeDevis.update({ where: { id }, data: { ...dto, traiteeParId: user.id }, include: INCLUDE_DEVIS });
        await this.tracer(user, `Traitement du devis ${d.reference}${dto.statut ? ` : ${dto.statut}` : ""}`, id);
        return d;
    }

    // ─── Inscription publique à une formation ───

    async inscrire(formationId: number, dto: InscriptionFormationDto) {
        const f = await this.prisma.cabinetFormation.findFirst({ where: { id: formationId, statut: "PUBLIEE" }, include: { _count: { select: { inscriptions: true } } } });
        if (!f) throw new NotFoundException("Formation introuvable.");
        if (!f.inscriptionOuverte) throw new BadRequestException("Les inscriptions à cette formation sont fermées.");
        if (f.placesMax && f._count.inscriptions >= f.placesMax) throw new BadRequestException("Cette formation est complète.");
        const i = await this.prisma.inscription.create({ data: { ...dto, formationId } });
        await this.journal.enregistrer({ utilisateurNom: i.nomPrenoms, module: "Cabinet de conseil", action: `Inscription à la formation « ${f.titre} »`, elementId: i.id });
        return { id: i.id, message: "Votre inscription a bien été enregistrée.", createdAt: i.createdAt };
    }

    async formationPublique(id: number) {
        const f = await this.prisma.cabinetFormation.findFirst({
            where: { id, statut: "PUBLIEE" },
            select: {
                id: true, slug: true, titre: true, description: true, duree: true, publicVise: true, modalite: true, prix: true,
                dateSession: true, lieu: true, inscriptionOuverte: true, placesMax: true,
                expertise: { select: { slug: true, titre: true } }, _count: { select: { inscriptions: true } },
            },
        });
        if (!f) throw new NotFoundException("Formation introuvable.");
        const { _count, ...reste } = f;
        return { ...reste, placesRestantes: f.placesMax ? Math.max(0, f.placesMax - _count.inscriptions) : null };
    }

    // ─── Informations du cabinet ───

    async infos(): Promise<CabinetInfosDto> {
        const p = await this.prisma.parametre.findUnique({ where: { cle: CLE_CABINET } });
        return (p?.valeur as CabinetInfosDto) ?? {};
    }

    async enregistrerInfos(dto: CabinetInfosDto, user: UtilisateurConnecte) {
        const valeur = dto as unknown as Prisma.InputJsonValue;
        await this.prisma.parametre.upsert({ where: { cle: CLE_CABINET }, update: { valeur }, create: { cle: CLE_CABINET, valeur } });
        await this.tracer(user, "Mise à jour des informations du cabinet");
        return this.infos();
    }

    private tracer(user: UtilisateurConnecte, action: string, elementId?: number) {
        return this.journal.enregistrer({ userId: user.id, utilisateurNom: user.nomComplet, module: "Cabinet de conseil", action, elementId });
    }
}
