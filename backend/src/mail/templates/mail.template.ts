

// Gabarit HTML des e-mails CAPH-CI.
// Tableaux + styles en ligne : seul format affiché correctement par Gmail, Outlook et les mobiles.

export const LOGO_CID = "logo-caph-ci";

const C = {
    marine: "#0a1a3d",
    orange: "#E8740C", // orange du logo
    vert: "#0E8A3E", // vert du logo
    texte: "#1f2937",
    doux: "#6b7280",
    fond: "#f3f5f9",
    ligne: "#e5e7eb",
};

export type Encadre = { ton: "info" | "succes" | "alerte" | "erreur"; titre?: string; texte: string };

export interface ContenuMail {
    /** Texte d'aperçu affiché par la messagerie à côté de l'objet. */
    apercu: string;
    titre: string;
    salutation?: string;
    paragraphes: string[];
    /** Code à 6 chiffres mis en évidence. */
    code?: string;
    bouton?: { libelle: string; url: string };
    encadre?: Encadre;
    /** Lignes « libellé : valeur » (ex. numéro de dossier). */
    details?: [string, string][];
    /** Petit texte sous le contenu (sécurité, validité du lien…). */
    note?: string;
}

const echapper = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Texte saisi par un utilisateur → HTML sûr, sauts de ligne conservés. */
const texteHtml = (s: string) => echapper(s).replace(/\n/g, "<br>");

const TONS: Record<Encadre["ton"], { fond: string; bord: string; texte: string }> = {
    info: { fond: "#eef3fc", bord: "#163370", texte: "#163370" },
    succes: { fond: "#ecfdf3", bord: C.vert, texte: "#065f2c" },
    alerte: { fond: "#fff7ed", bord: C.orange, texte: "#9a3412" },
    erreur: { fond: "#fef2f2", bord: "#b91c1c", texte: "#991b1b" },
};

export function gabaritHtml(c: ContenuMail, avecLogo: boolean): string {
    const police = "font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;";
    const p = (t: string) => `<p style="margin:0 0 16px;${police}font-size:15px;line-height:24px;color:${C.texte};">${texteHtml(t)}</p>`;

    const entete = avecLogo
        ? `<img src="cid:${LOGO_CID}" width="120" height="105" alt="CAPH-CI" style="display:block;margin:0 auto;border:0;outline:none;width:120px;height:auto;">`
        : `<span style="${police}font-size:26px;font-weight:800;color:${C.marine};">CAPH<span style="color:${C.orange};">-CI</span></span>`;

    const code = c.code
        ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:8px auto 24px;">
             <tr><td style="background:${C.fond};border:1px dashed ${C.orange};border-radius:10px;padding:16px 28px;${police}font-size:34px;font-weight:700;letter-spacing:10px;color:${C.marine};text-align:center;">${echapper(c.code)}</td></tr>
           </table>`
        : "";

    const bouton = c.bouton
        ? `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:8px auto 24px;">
             <tr><td style="border-radius:8px;background:${C.orange};">
               <a href="${echapper(c.bouton.url)}" target="_blank" style="display:inline-block;padding:14px 28px;${police}font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">${echapper(c.bouton.libelle)}</a>
             </td></tr>
           </table>
           <p style="margin:0 0 16px;${police}font-size:12px;line-height:18px;color:${C.doux};text-align:center;">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br><a href="${echapper(c.bouton.url)}" style="color:#163370;word-break:break-all;">${echapper(c.bouton.url)}</a></p>`
        : "";

    const encadre = c.encadre
        ? (() => {
              const t = TONS[c.encadre.ton];
              return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
                <tr><td style="background:${t.fond};border-left:4px solid ${t.bord};border-radius:6px;padding:14px 16px;${police}font-size:14px;line-height:22px;color:${t.texte};">
                  ${c.encadre.titre ? `<strong>${echapper(c.encadre.titre)}</strong><br>` : ""}${texteHtml(c.encadre.texte)}
                </td></tr></table>`;
          })()
        : "";

    const details = c.details?.length
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:1px solid ${C.ligne};border-radius:8px;">
             ${c.details
                 .map(
                     ([k, v], i) => `<tr>
                 <td style="padding:10px 14px;${police}font-size:13px;color:${C.doux};${i ? `border-top:1px solid ${C.ligne};` : ""}">${echapper(k)}</td>
                 <td style="padding:10px 14px;${police}font-size:14px;font-weight:700;color:${C.texte};text-align:right;${i ? `border-top:1px solid ${C.ligne};` : ""}">${echapper(v)}</td></tr>`,
                 )
                 .join("")}
           </table>`
        : "";

    const note = c.note ? `<p style="margin:8px 0 0;${police}font-size:13px;line-height:20px;color:${C.doux};">${texteHtml(c.note)}</p>` : "";

    return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${echapper(c.titre)}</title>
</head>
<body style="margin:0;padding:0;background:${C.fond};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${echapper(c.apercu)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fond};">
  <tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${C.ligne};">
      <!-- Bandeau aux couleurs du logo -->
      <tr><td style="font-size:0;line-height:0;height:6px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="34%" style="background:${C.orange};height:6px;"></td><td width="32%" style="background:#ffffff;height:6px;"></td><td width="34%" style="background:${C.vert};height:6px;"></td>
        </tr></table>
      </td></tr>
      <tr><td align="center" style="padding:28px 32px 8px;">${entete}</td></tr>
      <tr><td style="padding:8px 32px 0;">
        <h1 style="margin:0 0 20px;${police}font-size:22px;line-height:30px;font-weight:700;color:${C.marine};text-align:center;">${echapper(c.titre)}</h1>
        ${c.salutation ? p(c.salutation) : ""}
        ${c.paragraphes.map(p).join("")}
        ${code}${encadre}${details}${bouton}${note}
      </td></tr>
      <tr><td style="padding:24px 32px 0;"><div style="border-top:1px solid ${C.ligne};"></div></td></tr>
      <tr><td style="padding:16px 32px 28px;${police}font-size:12px;line-height:18px;color:${C.doux};text-align:center;">
        <strong style="color:${C.marine};">Coordination des Associations de Personnes Handicapées de Côte d'Ivoire</strong><br>
        Siège national : Abobo Sogefiha – Abidjan, Côte d'Ivoire<br>
        Ensemble pour une Côte d'Ivoire inclusive, accessible et solidaire.<br><br>
        <span style="color:#9ca3af;">Ce message vous a été envoyé automatiquement, merci de ne pas y répondre.</span>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** Version texte (lecteurs d'écran, messageries sans HTML). */
export function gabaritTexte(c: ContenuMail): string {
    return [
        c.titre,
        "",
        ...(c.salutation ? [c.salutation, ""] : []),
        ...c.paragraphes.flatMap((x) => [x, ""]),
        ...(c.code ? [`Code : ${c.code}`, ""] : []),
        ...(c.encadre ? [[c.encadre.titre, c.encadre.texte].filter(Boolean).join(" — "), ""] : []),
        ...(c.details ?? []).map(([k, v]) => `${k} : ${v}`),
        ...(c.details?.length ? [""] : []),
        ...(c.bouton ? [`${c.bouton.libelle} : ${c.bouton.url}`, ""] : []),
        ...(c.note ? [c.note, ""] : []),
        "—",
        "CAPH-CI — Coordination des Associations de Personnes Handicapées de Côte d'Ivoire",
        "Siège national : Abobo Sogefiha – Abidjan",
    ].join("\n");
}
