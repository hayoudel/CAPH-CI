import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { unlink, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { DOSSIER_PRIVE, DOSSIER_PUBLIC, FichierEnregistre, TYPES_AUTORISES } from "./uploads.constants";

/**
 * Multer (busboy) lit le nom du fichier en latin1 : « IDENTITÉ » arrive en « IDENTITÃ\u0089 ».
 * On le relit en UTF-8, sauf s'il contient déjà des caractères hors latin1 (déjà correct).
 */
export function nomUtf8(nom: string): string {
    if (/[^\u0000-\u00ff]/.test(nom)) return nom;
    const relu = Buffer.from(nom, "latin1").toString("utf8");
    return relu.includes("\ufffd") ? nom : relu;
}

@Injectable()
export class UploadsService {
    /** Fichiers publics (images, logos, médias) : servis tels quels sous /uploads. Privés : jamais exposés directement. */
    async enregistrer(fichier: Express.Multer.File | undefined, prive: boolean): Promise<FichierEnregistre> {
        if (!fichier) throw new BadRequestException("Aucun fichier reçu (champ « fichier »).");
        const extensions = TYPES_AUTORISES[fichier.mimetype];
        const ext = extname(fichier.originalname).toLowerCase();
        if (!extensions || !extensions.includes(ext)) {
            throw new BadRequestException("Type de fichier non autorisé.");
        }
        if (prive && fichier.mimetype === "image/svg+xml") throw new BadRequestException("Les fichiers SVG ne sont acceptés que pour les images publiques.");
        const nom = `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}${ext}`;
        await writeFile(join(prive ? DOSSIER_PRIVE : DOSSIER_PUBLIC, nom), fichier.buffer);
        return {
            url: prive ? `prive/${nom}` : `/uploads/${nom}`,
            nomFichier: nomUtf8(fichier.originalname).slice(0, 200),
            mimeType: fichier.mimetype,
            taille: fichier.size,
        };
    }

    /** Chemin disque d'un fichier enregistré (public ou privé), avec protection contre ../ */
    chemin(url: string): string {
        const prive = url.startsWith("prive/");
        const nom = url.replace(/^prive\//, "").replace(/^\/uploads\//, "");
        if (!/^[a-z0-9-]+\.[a-z0-9]+$/i.test(nom)) throw new NotFoundException("Fichier introuvable.");
        const chemin = join(prive ? DOSSIER_PRIVE : DOSSIER_PUBLIC, nom);
        if (!existsSync(chemin)) throw new NotFoundException("Fichier introuvable.");
        return chemin;
    }

    async supprimer(url?: string | null) {
        if (!url) return;
        try {
            await unlink(this.chemin(url));
        } catch {
            /* déjà absent */
        }
    }
}
