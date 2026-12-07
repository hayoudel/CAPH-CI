import { randomBytes } from "node:crypto";

export function slugifier(texte: string): string {
    return texte
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80) || "element";
}

/** Slug unique : ajoute un suffixe court si le slug existe déjà. */
export async function slugUnique(texte: string, existe: (slug: string) => Promise<boolean>): Promise<string> {
    const base = slugifier(texte);
    if (!(await existe(base))) return base;
    for (let i = 0; i < 5; i++) {
        const candidat = `${base}-${randomBytes(3).toString("hex")}`;
        if (!(await existe(candidat))) return candidat;
    }
    return `${base}-${Date.now().toString(36)}`;
}

/** Référence lisible : PREFIXE-2026-8F3A2C */
export function reference(prefixe: string): string {
    return `${prefixe}-${new Date().getFullYear()}-${randomBytes(3).toString("hex").toUpperCase()}`;
}
