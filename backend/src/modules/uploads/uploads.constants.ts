import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export const DOSSIER_UPLOADS = resolve(process.cwd(), "uploads");
export const DOSSIER_PUBLIC = join(DOSSIER_UPLOADS, "public");
export const DOSSIER_PRIVE = join(DOSSIER_UPLOADS, "prive");
// Création des dossiers au démarrage
for (const d of [DOSSIER_PUBLIC, DOSSIER_PRIVE]) if (!existsSync(d)) mkdirSync(d, { recursive: true });

export const TAILLE_MAX = 25 * 1024 * 1024;

export const TYPES_AUTORISES: Record<string, string[]> = {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
    "image/svg+xml": [".svg"], // public uniquement, servi avec une CSP « sandbox » (voir main.ts)
    "application/pdf": [".pdf"],
    "application/msword": [".doc"],
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    "application/vnd.ms-excel": [".xls"],
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    "application/vnd.ms-powerpoint": [".ppt"],
    "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
    "text/csv": [".csv"],
    "text/vtt": [".vtt"],
    "video/mp4": [".mp4"],
    "video/webm": [".webm"],
    "application/zip": [".zip"],
};

export interface FichierEnregistre {
    url: string; // public : /uploads/xxx ; privé : prive/xxx (servi par une route protégée)
    nomFichier: string;
    mimeType: string;
    taille: number;
}
