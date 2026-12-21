import { useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import { fileUrl } from "@/lib/api";
import { Alert } from "./Feedback";

/**
 * Source d'une vidéo de la médiathèque :
 * - fichier envoyé (/uploads/…) ou lien direct vers un .mp4 / .webm : lecteur HTML5 natif ;
 * - lien YouTube ou Vimeo : lecteur intégré du service (iframe) ;
 * - autre lien : on ne sait pas le lire, on propose de l'ouvrir.
 */
export function sourceVideo(url: string): { kind: "fichier"; src: string } | { kind: "integre"; src: string } | { kind: "lien"; src: string } {
    if (url.startsWith("/uploads/") || /\.(mp4|webm|ogv|ogg|mov)(\?|#|$)/i.test(url)) return { kind: "fichier", src: fileUrl(url) };
    try {
        const u = new URL(url);
        const hote = u.hostname.replace(/^www\.|^m\./, "");
        if (hote === "youtu.be") return { kind: "integre", src: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}` };
        if (hote === "youtube.com" || hote === "youtube-nocookie.com") {
            const id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)?.[1];
            if (id) return { kind: "integre", src: `https://www.youtube-nocookie.com/embed/${id}` };
        }
        if (hote === "vimeo.com" || hote === "player.vimeo.com") {
            const id = u.pathname.match(/(\d+)/)?.[1];
            if (id) return { kind: "integre", src: `https://player.vimeo.com/video/${id}` };
        }
    } catch {
        /* adresse invalide : traitée comme un simple lien */
    }
    return { kind: "lien", src: url };
}

/**
 * Image d'aperçu d'une vidéo, sans la lire :
 * - miniature choisie dans le formulaire si elle existe ;
 * - sinon image fournie par YouTube (Vimeo n'en fournit pas sans appel à son API) ;
 * - null pour un fichier envoyé : l'aperçu est alors la première image de la vidéo (voir ApercuVideo).
 */
export function miniatureVideo(url: string, miniatureUrl?: string | null): string | null {
    if (miniatureUrl) return fileUrl(miniatureUrl);
    const source = sourceVideo(url);
    const id = source.kind === "integre" ? source.src.match(/youtube-nocookie\.com\/embed\/([^/?#]+)/)?.[1] : undefined;
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

/** Pastille « lecture » posée sur un aperçu. */
export function PastilleLecture({ grande = false }: { grande?: boolean }) {
    return (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className={`flex items-center justify-center rounded-full bg-black/60 text-white shadow-lg ring-2 ring-white/80 ${grande ? "size-16" : "size-11"}`}>
                <Play className={`${grande ? "size-7" : "size-5"} translate-x-[1px] fill-current`} />
            </span>
        </span>
    );
}

/**
 * Aperçu d'une vidéo dans une vignette (grille de la médiathèque) : image de la miniature ou de YouTube,
 * sinon première image du fichier vidéo. Affiche `secours` si aucun aperçu n'est possible (lien externe inconnu, erreur).
 */
export function ApercuVideo({ url, miniatureUrl, titre, className = "", secours = null }: { url: string; miniatureUrl?: string | null; titre: string; className?: string; secours?: ReactNode }) {
    const [erreur, setErreur] = useState(false);
    const image = miniatureVideo(url, miniatureUrl);
    const source = sourceVideo(url);
    if (erreur || (!image && source.kind !== "fichier")) return <>{secours}</>;
    return (
        <span className={`relative block overflow-hidden bg-black ${className}`}>
            {image ? (
                <img src={image} alt={`Aperçu de la vidéo : ${titre}`} loading="lazy" onError={() => setErreur(true)} className="size-full object-cover" />
            ) : (
                // #t=0.1 : le navigateur affiche la première image sans lire la vidéo
                <video src={`${source.src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-label={`Aperçu de la vidéo : ${titre}`} onError={() => setErreur(true)} className="pointer-events-none size-full object-cover" />
            )}
            <PastilleLecture />
        </span>
    );
}

/** Lecteur vidéo avec commandes natives (lecture, pause, volume, plein écran) et message clair si la vidéo ne se charge pas. */
export function LecteurVideo({ url, titre, sousTitresUrl, mimeType, miniatureUrl }: { url: string; titre: string; sousTitresUrl?: string | null; mimeType?: string | null; miniatureUrl?: string | null }) {
    const [erreur, setErreur] = useState(false);
    const [lancee, setLancee] = useState(false);
    const [imageKo, setImageKo] = useState(false);
    const source = sourceVideo(url);
    const image = miniatureVideo(url, miniatureUrl);

    if (source.kind === "lien") {
        return (
            <Alert kind="info">
                Cette vidéo est hébergée sur un service qui ne peut pas être lu ici : <a href={url} target="_blank" rel="noreferrer" className="underline">ouvrir la vidéo dans un nouvel onglet</a>.
            </Alert>
        );
    }
    if (source.kind === "integre" && !lancee) {
        // Aperçu d'abord ; le lecteur YouTube / Vimeo n'est chargé qu'au clic.
        return (
            <button type="button" onClick={() => setLancee(true)} className="group relative block aspect-video w-full overflow-hidden rounded-lg bg-black" aria-label={`Lire la vidéo : ${titre}`}>
                {image && !imageKo ? (
                    <img src={image} alt="" onError={() => setImageKo(true)} className="size-full object-cover transition-opacity group-hover:opacity-90" />
                ) : (
                    <span className="flex size-full items-center justify-center text-sm text-white/70">{titre}</span>
                )}
                <PastilleLecture grande />
            </button>
        );
    }
    if (source.kind === "integre") {
        return (
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
                <iframe src={`${source.src}?autoplay=1`} title={titre} className="size-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            </div>
        );
    }
    if (erreur) {
        return (
            <Alert kind="error">
                La vidéo ne peut pas être chargée : le fichier est introuvable ou son format n'est pas pris en charge par ce navigateur (formats acceptés : MP4, WebM).{" "}
                <a href={source.src} target="_blank" rel="noreferrer" className="underline">Ouvrir le fichier</a>
            </Alert>
        );
    }
    const type = mimeType && mimeType.startsWith("video/") && mimeType !== "video/externe" ? mimeType : undefined;
    return (
        <video controls preload="metadata" playsInline poster={miniatureUrl ? fileUrl(miniatureUrl) : undefined} className="w-full rounded-lg bg-black" aria-label={titre} onError={() => setErreur(true)}>
            <source src={miniatureUrl ? source.src : `${source.src}#t=0.1`} type={type} onError={() => setErreur(true)} />
            {sousTitresUrl && <track kind="subtitles" srcLang="fr" label="Français" src={fileUrl(sousTitresUrl)} default />}
            Votre navigateur ne peut pas lire cette vidéo.
        </video>
    );
}
