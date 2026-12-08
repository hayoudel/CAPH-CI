import DOMPurify from "dompurify";

/** HTML nettoyé avant affichage (aperçus). */
export const htmlSur = (html: string) => ({ __html: DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }) });
