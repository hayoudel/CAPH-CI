import { useState } from "react";
import { Download, Eye, FileText } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { apiError, downloadFile, fetchBlob } from "@/lib/api";
import { formatSize } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

export type PieceAffichee = { id: string | number; nomFichier: string; taille: number; libelle?: string | null; mimeType?: string | null };

const MAX_PIECES = 6;
const TYPES_PAR_EXTENSION: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

function typeDocument(f: PieceAffichee, mimeReseau: string): string {
    const ext = f.nomFichier.split(".").pop()?.toLowerCase() ?? "";
    const parExtension = TYPES_PAR_EXTENSION[ext];
    const connu = (t?: string | null) => !!t && (t === "application/pdf" || t.startsWith("image/"));
    if (connu(f.mimeType)) return f.mimeType!;
    if (parExtension) return parExtension;
    if (connu(mimeReseau)) return mimeReseau;
    return f.mimeType || mimeReseau || "application/octet-stream";
}
const MAX_COLONNES = 3;

/**
 * Pièces jointes dans un seul bloc : une case par document, séparées par un trait,
 * 3 colonnes au plus (6 documents = 2 lignes de 3) ; la dernière ligne est complétée par des cases vides.
 * Aperçu sur la page + téléchargement.
 */
export function PiecesJointes({ fichiers, chemin, paramsTelechargement }: {
    fichiers: PieceAffichee[];
    chemin: (f: PieceAffichee) => string;
    paramsTelechargement?: Record<string, unknown>;
}) {
    const toast = useToast();
    const [apercu, setApercu] = useState<{ url: string; nom: string; mime: string } | null>(null);
    const pieces = fichiers.slice(0, MAX_PIECES);
    const colonnes = Math.min(pieces.length, MAX_COLONNES);
    // Cases vides pour compléter la dernière ligne (ex. 5 documents → 6 cases), afin que la grille reste régulière.
    const casesVides = colonnes ? (colonnes - (pieces.length % colonnes)) % colonnes : 0;

    const fermer = () => setApercu((cur) => { if (cur) URL.revokeObjectURL(cur.url); return null; });
    const voir = async (f: PieceAffichee) => {
        try {
            const { blob, mime } = await fetchBlob(chemin(f));
            // Le type renvoyé par le réseau n'est pas fiable (proxy, navigateur) : on se fie au type enregistré, puis à l'extension.
            const type = typeDocument(f, mime);
            const url = URL.createObjectURL(blob.type === type ? blob : new Blob([blob], { type }));
            setApercu((cur) => {
                if (cur) URL.revokeObjectURL(cur.url);
                return { url, nom: f.nomFichier, mime: type };
            });
        } catch (e) {
            toast.error("Aperçu impossible", apiError(e).message);
        }
    };
    const telecharger = (f: PieceAffichee) =>
        downloadFile(chemin(f), paramsTelechargement, f.nomFichier).catch((e) => toast.error("Téléchargement impossible", apiError(e).message));

    if (!pieces.length) return <p className="text-sm text-muted">Aucune pièce jointe.</p>;

    return (
        <>
            <div className="overflow-hidden rounded-lg border border-line">
                <div className="grid" style={{ gridTemplateColumns: `repeat(${colonnes}, minmax(0, 1fr))` }}>
                    {pieces.map((f, i) => (
                        <div key={f.id} className={cn("flex min-w-0 flex-col gap-1 px-2.5 py-1.5", i % colonnes !== 0 && "border-l border-line", i >= colonnes && "border-t border-line")}>
                            <button type="button" onClick={() => voir(f)} className="min-w-0 text-left hover:text-brand-700" title={`Voir : ${f.nomFichier}`}>
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-brand-700">
                                    <FileText className="size-3.5 shrink-0" aria-hidden />
                                    <span className="truncate">{f.libelle || f.nomFichier}</span>
                                </span>
                                {f.libelle && <span className="block truncate text-[11px] text-muted">{f.nomFichier}</span>}
                                <span className="block text-[10px] leading-tight text-muted">{formatSize(f.taille)}</span>
                            </button>
                            <div className="mt-auto -ml-1.5 flex flex-wrap items-center">
                                <button type="button" onClick={() => voir(f)} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                                    <Eye className="size-3.5" aria-hidden /> Voir
                                </button>
                                <button type="button" onClick={() => telecharger(f)} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                                    <Download className="size-3.5" aria-hidden /> Télécharger
                                </button>
                            </div>
                        </div>
                    ))}
                    {Array.from({ length: casesVides }, (_, k) => {
                        const i = pieces.length + k;
                        return <div key={`vide-${k}`} aria-hidden className={cn("min-h-[3.5rem] bg-slate-50/60", i % colonnes !== 0 && "border-l border-line", i >= colonnes && "border-t border-line")} />;
                    })}
                </div>
            </div>

            <Modal open={!!apercu} onClose={fermer} title={apercu?.nom ?? "Aperçu du document"} size="xl"
                footer={apercu ? <Button variant="secondary" icon={<Download className="size-4" />} onClick={() => { const a = document.createElement("a"); a.href = apercu.url; a.download = apercu.nom; a.click(); }}>Télécharger</Button> : undefined}>
                {apercu && (
                    apercu.mime.startsWith("image/") ? (
                        <img src={apercu.url} alt={apercu.nom} className="max-h-[70vh] w-full rounded object-contain" />
                    ) : apercu.mime === "application/pdf" ? (
                        <iframe src={apercu.url} title={apercu.nom} className="h-[70vh] w-full rounded border border-line" />
                    ) : (
                        <div className="space-y-3 text-sm text-muted">
                            <p>Aperçu non disponible pour ce type de fichier ({apercu.mime || "inconnu"}).</p>
                            <p>Utilisez le bouton « Télécharger » pour l’ouvrir.</p>
                        </div>
                    )
                )}
            </Modal>
        </>
    );
}
