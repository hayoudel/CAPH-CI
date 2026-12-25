import { BadRequestException, Injectable, NotFoundException, UnsupportedMediaTypeException } from "@nestjs/common";
import type { Response } from "express";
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

/** Types que le navigateur sait afficher sans plugin (les SVG et les formats Office sont exclus). */
export const TYPES_PREVISUALISABLES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export function estPrevisualisable(mimeType: string | null | undefined): boolean {
    return !!mimeType && TYPES_PREVISUALISABLES.includes(mimeType);
}

/** Type MIME déduit de l'extension (pour les fichiers dont le type n'est pas stocké en base). */
function mimeDepuisExtension(ext: string): string | undefined {
    return Object.entries(TYPES_AUTORISES).find(([, exts]) => exts.includes(ext.toLowerCase()))?.[0];
}

/** Champs ajoutés aux documents listés pour que le front sache s'il peut afficher un aperçu. */
export function lienApercu(id: number, mimeType: string, base: string) {
    const apercu = estPrevisualisable(mimeType);
    return { previsualisable: apercu, previewUrl: apercu ? `${base}/${id}/preview` : null, downloadUrl: `${base}/${id}/download` };
}

@Injectable()
export class UploadsService {
    /**
     * Envoie un fichier : en téléchargement, ou en aperçu (« inline ») pour les PDF et images.
     * Pour un aperçu, l'API autorise son affichage dans une iframe des sites front déclarés (CORS).
     */
    envoyer(res: Response, url: string, nomFichier: string, apercu = false, mimeType?: string | null) {
        const chemin = this.chemin(url);
        if (!apercu) return res.download(chemin, nomFichier);
        const type = mimeType || mimeDepuisExtension(extname(chemin));
        if (!estPrevisualisable(type)) {
            throw new UnsupportedMediaTypeException("Aperçu indisponible pour ce type de fichier : utilisez le téléchargement.");
        }
        const ascii = nomFichier.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "");
        const origines = [process.env.BACKOFFICE_URL, process.env.SITE_URL, process.env.ESPACE_MEMBRES_URL].filter(Boolean);
        res.removeHeader("X-Frame-Options");
        res.setHeader("Content-Security-Policy", `frame-ancestors 'self' ${origines.join(" ")}`.trim());
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, max-age=0, must-revalidate");
        return res.sendFile(chemin, {
            headers: {
                "Content-Type": type as string,
                "Content-Disposition": `inline; filename="${ascii || "document"}"; filename*=UTF-8''${encodeURIComponent(nomFichier)}`,
            },
        });
    }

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
