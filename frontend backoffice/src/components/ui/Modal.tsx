import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";
import { Textarea } from "./Field";

// Piège le focus dans la boîte de dialogue et gère Échap
function useDialog(open: boolean, onClose: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        const node = ref.current;
        const focusables = () => [...(node?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]') ?? [])];
        setTimeout(() => (node?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[1] ?? focusables()[0])?.focus(), 30);
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.stopPropagation();
                onClose();
            }
            if (e.key === "Tab") {
                const f = focusables();
                if (!f.length) return;
                if (e.shiftKey && document.activeElement === f[0]) {
                    e.preventDefault();
                    f[f.length - 1].focus();
                } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
                    e.preventDefault();
                    f[0].focus();
                }
            }
        };
        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
            previous?.focus?.();
        };
    }, [open, onClose]);
    return ref;
}

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = "md",
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: "sm" | "md" | "lg" | "xl";
}) {
    const ref = useDialog(open, onClose);
    if (!open) return null;
    const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
    return createPortal(
        <div className="animate-fade fixed inset-0 z-[70] flex items-end justify-center bg-brand-900/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="modal-title" className={cn("animate-pop flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-xl", width)}>
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div>
                        <h2 id="modal-title" className="text-lg font-bold">
                            {title}
                        </h2>
                        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
                    </div>
                    <button onClick={onClose} className="-mr-1 rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink" aria-label="Fermer">
                        <X className="size-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-slate-50/60 px-5 py-3.5">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
}

export function Drawer({
    open,
    onClose,
    title,
    subtitle,
    children,
    footer,
    width = "max-w-2xl",
    headerExtra,
}: {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    subtitle?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    width?: string;
    headerExtra?: ReactNode;
}) {
    const ref = useDialog(open, onClose);
    if (!open) return null;
    return createPortal(
        <div className="animate-fade fixed inset-0 z-[60] flex justify-end bg-brand-900/35" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="drawer-title" className={cn("animate-drawer flex h-full w-full flex-col bg-white shadow-2xl", width)}>
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div className="min-w-0">
                        <h2 id="drawer-title" className="text-lg font-bold leading-snug">
                            {title}
                        </h2>
                        {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
                    </div>
                    <div className="flex items-center gap-1">
                        {headerExtra}
                        <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink" aria-label="Fermer le panneau">
                            <X className="size-5" />
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-slate-50/60 px-5 py-3.5">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
}

const PIECES_COMPLEMENT = [
    "Statuts de l'association",
    "Règlement intérieur",
    "Récépissé de déclaration",
    "Procès-verbal de l'assemblée générale constitutive",
    "Liste des membres du bureau",
    "Autres pièces (facultatif)",
] as const;
const AUTRES_PIECES = "Autres pièces (facultatif)";

export type ConfirmOptions = {
    title: string;
    message: ReactNode;
    confirmLabel?: string;
    danger?: boolean;
    requireReason?: { label: string; placeholder?: string };
    /** Demande de complément adhésion : cases à cocher + message optionnel. */
    requirePieces?: boolean;
    onConfirm: (payload?: any) => Promise<unknown> | void;
};

// Modale de confirmation pour toute action sensible
export function ConfirmDialog({ options, onClose }: { options: ConfirmOptions | null; onClose: () => void }) {
    const [loading, setLoading] = useState(false);
    const [reason, setReason] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [piecesError, setPiecesError] = useState("");
    useEffect(() => {
        setReason("");
        setSelected([]);
        setError("");
        setPiecesError("");
    }, [options]);
    if (!options) return null;

    const togglePiece = (piece: string) => {
        setSelected((cur) => (cur.includes(piece) ? cur.filter((p) => p !== piece) : [...cur, piece]));
        setPiecesError("");
    };

    const confirm = async () => {
        if (options.requireReason && !reason.trim()) {
            setError("Ce champ est obligatoire");
            return;
        }
        if (options.requirePieces) {
            if (selected.length === 0) {
                setPiecesError("Sélectionnez au moins une pièce manquante.");
                return;
            }
            if (selected.includes(AUTRES_PIECES) && !reason.trim()) {
                setError("Précisez les autres pièces demandées.");
                return;
            }
        }
        setLoading(true);
        try {
            if (options.requirePieces) {
                await options.onConfirm({ piecesManquantes: selected, message: reason.trim() || undefined });
            } else {
                await options.onConfirm(reason.trim() || undefined);
            }
            onClose();
        } catch {
            /* l'erreur est déjà notifiée ; la boîte reste ouverte pour réessayer */
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            open
            onClose={onClose}
            title={options.title}
            size="sm"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        Annuler
                    </Button>
                    <Button variant={options.danger ? "danger" : "primary"} onClick={confirm} loading={loading} data-autofocus>
                        {options.confirmLabel ?? "Confirmer"}
                    </Button>
                </>
            }
        >
            <div className="flex gap-3">
                {options.danger && (
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                        <AlertTriangle className="size-5" aria-hidden />
                    </span>
                )}
                <div className="flex-1 text-sm text-muted">{options.message}</div>
            </div>
            {options.requireReason && (
                <div className="mt-4">
                    <Textarea label={options.requireReason.label} placeholder={options.requireReason.placeholder} value={reason} onChange={(e) => setReason(e.target.value)} error={error} required rows={3} />
                </div>
            )}
            {options.requirePieces && (
                <div className="mt-4 space-y-3">
                    <fieldset>
                        <legend className="text-sm font-medium text-slate-900">Pièces manquantes <span className="text-red-600">*</span></legend>
                        <div className="mt-2 space-y-2">
                            {PIECES_COMPLEMENT.map((piece) => (
                                <label key={piece} className="flex items-start gap-2 text-sm text-slate-700">
                                    <input type="checkbox" className="mt-0.5" checked={selected.includes(piece)} onChange={() => togglePiece(piece)} />
                                    <span>{piece}{piece === AUTRES_PIECES ? <span className="ml-1 text-muted">(préciser ci-dessous)</span> : null}</span>
                                </label>
                            ))}
                        </div>
                        {piecesError && <p className="mt-2 text-sm text-red-600">{piecesError}</p>}
                    </fieldset>
                    <Textarea
                        label="Message (optionnel)"
                        placeholder="Ajoutez un message ou précisez les autres pièces demandées…"
                        value={reason}
                        onChange={(e) => { setReason(e.target.value); setError(""); }}
                        error={error}
                        required={selected.includes(AUTRES_PIECES)}
                        rows={3}
                    />
                </div>
            )}
        </Modal>
    );
}

// Hook pratique : const { confirm, dialog } = useConfirm();
export function useConfirm() {
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    return { confirm: setOptions, dialog: <ConfirmDialog options={options} onClose={() => setOptions(null)} /> };
}