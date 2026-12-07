// Formats français (Côte d'Ivoire)
const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
const dateLongFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const numberFmt = new Intl.NumberFormat("fr-FR");

const valid = (d?: string | Date | null) => (d ? new Date(d) : null);

export const formatDate = (d?: string | Date | null) => (valid(d) ? dateFmt.format(new Date(d!)) : "—");
export const formatDateLong = (d?: string | Date | null) => (valid(d) ? dateLongFmt.format(new Date(d!)) : "—");
export const formatDateTime = (d?: string | Date | null) => (valid(d) ? dateTimeFmt.format(new Date(d!)) : "—");
export const formatTime = (d?: string | Date | null) => (valid(d) ? timeFmt.format(new Date(d!)) : "");
export const formatNumber = (n?: number | null) => (n === null || n === undefined ? "—" : numberFmt.format(n));
export const formatFCFA = (n?: number | null) => (n === null || n === undefined ? "—" : `${numberFmt.format(Math.round(n))} FCFA`);
export const formatCompactFCFA = (n?: number | null) => {
    if (n === null || n === undefined) return "—";
    if (n >= 1e9) return `${(n / 1e9).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} Md FCFA`;
    if (n >= 1e6) return `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M FCFA`;
    return formatFCFA(n);
};
export const formatSize = (bytes?: number | null) => {
    if (!bytes) return "—";
    const units = ["o", "Ko", "Mo", "Go"];
    let i = 0;
    let v = bytes;
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024;
        i++;
    }
    return `${v.toLocaleString("fr-FR", { maximumFractionDigits: i ? 1 : 0 })} ${units[i]}`;
};

export const daysUntil = (d?: string | Date | null) => {
    if (!d) return null;
    const ms = new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
    return Math.round(ms / 86400000);
};

export const relativeTime = (d?: string | Date | null) => {
    if (!d) return "—";
    const diff = (Date.now() - new Date(d).getTime()) / 1000;
    if (diff < 60) return "à l'instant";
    if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
    if (diff < 86400 * 7) return `il y a ${Math.floor(diff / 86400)} j`;
    return formatDate(d);
};

// Pour les champs <input type="date"> et <input type="datetime-local">
export const toInputDate = (d?: string | Date | null) => {
    if (!d) return "";
    const x = new Date(d);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const toInputDateTime = (d?: string | Date | null) => {
    if (!d) return "";
    const x = new Date(d);
    return `${toInputDate(x)}T${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`;
};

export const initials = (name?: string) =>
    (name ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join("");
