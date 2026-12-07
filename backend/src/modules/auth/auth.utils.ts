import bcrypt from "bcrypt";
import type { Request } from "express";
import { createHash, randomBytes } from "node:crypto";
import { AuthService } from "./auth.service";

export const COOKIE_REFRESH = "caph_refresh";
/**
 * Cookie de session de l'espace membres. Distinct de celui du back-office : sur un même domaine (ex. localhost),
 * les deux applications partagent leurs cookies ; un seul nom ferait se remplacer les sessions l'une l'autre.
 */
export const COOKIE_REFRESH_MEMBRES = "caph_refresh_membres";
/** ?espace=membres : requête de l'espace membres. Sinon : back-office (comportement d'origine). */
export const cookieDeSession = (espace?: string) => (espace === "membres" || espace === "MEMBRES" ? COOKIE_REFRESH_MEMBRES : COOKIE_REFRESH);
export const MESSAGE_PERSONNEL_ESPACE_MEMBRES = "Les comptes du personnel CAPH-CI se connectent au back-office. Cet espace est réservé aux membres.";
export const LIMITE_STRICTE = { default: { limit: 5, ttl: 60_000 } };

export function contexte(req: Request): ContexteRequete {
    return { ip: req.ip, userAgent: req.headers["user-agent"] };
}

export interface ContexteRequete {
    ip?: string;
    userAgent?: string;
}

export interface SessionOuverte {
    accessToken: string;
    refreshToken: string;
    refreshExpiresAt: Date;
    user: ReturnType<AuthService["profil"]>;
}

export type ResultatConnexion =
    | { etape: "CODE_REQUIS"; challengeId: string; emailMasque: string; expireDans: number }
    | { etape: "CONNECTE"; session: SessionOuverte };

export const COUT_BCRYPT = 12;
// Hash factice : évite de révéler par le temps de réponse qu'un e-mail n'existe pas.
export const HASH_FACTICE = bcrypt.hashSync(randomBytes(16).toString("hex"), COUT_BCRYPT);
export const MESSAGE_IDENTIFIANTS = "E-mail ou mot de passe incorrect.";

export function sha256(valeur: string): string {
    return createHash("sha256").update(valeur).digest("hex");
}

export function masquerEmail(email: string): string {
    const [local, domaine] = email.split("@");
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${"•".repeat(Math.max(local.length - visible.length, 3))}@${domaine}`;
}
