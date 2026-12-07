import { ConfigService } from "@nestjs/config";

/**
 * Adresse de l'application de l'espace membres (pages de connexion, d'activation et de l'espace).
 * ESPACE_MEMBRES_URL si elle est définie ; sinon, l'ancien emplacement SITE_URL/espace-membres.
 */
export function urlEspaceMembres(config: ConfigService): string {
    const url = config.get<string>("ESPACE_MEMBRES_URL")?.trim();
    return (url || `${config.get<string>("SITE_URL") ?? ""}/espace-membres`).replace(/\/+$/, "");
}
