import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";
import { Textarea } from "./Field";

// --- Pile de drawers (superposition) ---
const drawerStack: string[] = [];
let lockCount = 0;
const lockBody = () => { lockCount++; if (lockCount === 1) document.body.style.overflow = "hidden"; };
const unlockBody = () => { lockCount = Math.max(0, lockCount - 1); if (lockCount === 0) document.body.style.overflow = ""; };
const pushDrawer = (id: string) => { if (!drawerStack.includes(id)) drawerStack.push(id); };
const removeDrawer = (id: string) => { const i = drawerStack.indexOf(id); if (i >= 0) drawerStack.splice(i, 1); };
const isTopDrawer = (id: string) => drawerStack[drawerStack.length - 1] === id;
const drawerDepth = (id: string) => { const i = drawerStack.indexOf(id); return i < 0 ? -1 : drawerStack.length - 1 - i; }; // 0 = au-dessus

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
            if (e.key === "Escape") { e.stopPropagation(); onClose(); }
            if (e.key === "Tab") {
                const f = focusables();
                if (!f.length) return;
                if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
                else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
            }
        };
        document.addEventListener("keydown", onKey);
        lockBody();
        return () => { document.removeEventListener("keydown", onKey); unlockBody(); previous?.focus?.(); };
    }, [open, onClose]);
    return ref;
}

const DRAWER_EXIT_MS = 280;

function useDrawerDialog(open: boolean, onClose: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    const id = useId();
    const [depth, setDepth] = useState(0);
    const [mounted, setMounted] = useState(open);
    const [closing, setClosing] = useState(false);
    // false au départ : un drawer monté déjà ouvert (<Drawer open>) doit lui aussi entrer dans la pile,
    // sinon il n'est jamais « au-dessus » et son voile plein écran bloque la page (ni clic dehors, ni Échap).
    const prevOpen = useRef(false);
    const timers = useRef<number[]>([]);
    const wasBehind = useRef(false);
    const prevFocus = useRef<HTMLElement | null>(null);
    const locked = useRef(false);

    const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
    const release = () => {
        const wasInStack = drawerStack.includes(id);
        removeDrawer(id);
        if (locked.current) { locked.current = false; unlockBody(); }
        if (wasInStack) window.dispatchEvent(new CustomEvent("drawer-stack"));
    };

    // nettoyage sécurité (unmount)
    useEffect(() => () => {
        clearTimers();
        release();
        prevOpen.current = false; // re-montage (StrictMode) : ré-enregistrement dans la pile
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ouverture / fermeture (fermeture animée : on garde dans la pile jusqu'à la fin => le dessous reste flouté)
    useEffect(() => {
        if (open) {
            clearTimers();
            setMounted(true);
            setClosing(false);
            if (!prevOpen.current) {
                wasBehind.current = false;
                prevFocus.current = (document.activeElement as HTMLElement | null) ?? null;
                if (!drawerStack.includes(id)) { pushDrawer(id); }
                if (!locked.current) { locked.current = true; lockBody(); }
                window.dispatchEvent(new CustomEvent("drawer-stack"));
            }
            prevOpen.current = true;
            return;
        }
        if (prevOpen.current) {
            prevOpen.current = false;
            setClosing(true);
            window.dispatchEvent(new CustomEvent("drawer-stack")); // dessous reste flouté pendant la sortie
            const t = window.setTimeout(() => {
                release();
                setMounted(false);
                setClosing(false);
                prevFocus.current?.focus?.();
            }, DRAWER_EXIT_MS);
            timers.current.push(t);
        } else if (mounted) {
            // état incohérent (fermé mais encore monté) : nettoyage immédiat
            clearTimers();
            release();
            setMounted(false);
            setClosing(false);
        }
    }, [open, id]); // eslint-disable-line react-hooks/exhaustive-deps

    // synchro profondeur + clavier/focus (actif seulement quand ouvert, pas pendant la fermeture)
    useEffect(() => {
        if (!mounted || closing) return;
        const node = ref.current;
        const sync = () => setDepth(drawerDepth(id));
        sync();
        window.addEventListener("drawer-stack", sync);
        const focusables = () => [...(node?.querySelectorAll<HTMLElement>('button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]') ?? [])];
        const focusTimer = window.setTimeout(() => { if (isTopDrawer(id)) (node?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables()[1] ?? focusables()[0])?.focus(); }, 30);
        const onKey = (e: KeyboardEvent) => {
            if (!isTopDrawer(id)) return;
            if (e.key === "Escape") { e.stopPropagation(); onClose(); }
            if (e.key === "Tab") {
                const f = focusables();
                if (!f.length) return;
                if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
                else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
            }
        };
        document.addEventListener("keydown", onKey);
        return () => {
            window.clearTimeout(focusTimer);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("drawer-stack", sync);
        };
    }, [mounted, closing, id, onClose]);

    // pendant la fermeture, garder la profondeur à jour
    useEffect(() => {
        if (!mounted) return;
        const sync = () => setDepth(drawerDepth(id));
        window.addEventListener("drawer-stack", sync);
        return () => window.removeEventListener("drawer-stack", sync);
    }, [mounted, id]);

    if (mounted && depth > 0) wasBehind.current = true;

    const behind = mounted && depth > 0;
    const topLayer = mounted && depth === 0;
    const top = topLayer && !closing;
    const closingTop = topLayer && closing;
    const resurface = top && wasBehind.current;

    useEffect(() => {
        if (top && wasBehind.current) {
            const t = window.setTimeout(() => { wasBehind.current = false; }, 320);
            return () => window.clearTimeout(t);
        }
    }, [top]);

    return { ref, mounted, closing, behind, top, closingTop, resurface, z: 60 + Math.max(0, drawerStack.indexOf(id)) * 10 };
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
        <div className="animate-fade fixed inset-0 z-[80] flex items-end justify-center bg-brand-900/45 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="modal-title" className={cn("animate-pop flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-xl", width)}>
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div>
                        <h2 id="modal-title" className="text-lg font-bold">{title}</h2>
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
    const { ref, mounted, closing, behind, top, closingTop, resurface, z } = useDrawerDialog(open, onClose);
    if (!mounted) return null;
    return createPortal(
        <div
            className={cn("fixed inset-0 flex justify-end transition-colors duration-300 ease-out", (top || closingTop) ? "bg-brand-900/35" : "bg-transparent", behind && "pointer-events-none")}
            style={{ zIndex: z }}
            onMouseDown={(e) => { if (top && e.target === e.currentTarget) onClose(); }}
        >
            <div
                ref={ref}
                role="dialog"
                aria-modal={top ? "true" : undefined}
                aria-hidden={behind ? true : undefined}
                aria-labelledby="drawer-title"
                className={cn(
                    "flex h-full w-full flex-col bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    width,
                    top && !resurface && "animate-drawer",
                    closing && "translate-x-full opacity-0",
                    behind && "pointer-events-none scale-[0.985] brightness-[0.82] blur-[2px]",
                    resurface && "scale-100 brightness-100 blur-0",
                )}
            >
                <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
                    <div className="min-w-0">
                        <h2 id="drawer-title" className="text-lg font-bold leading-snug">{title}</h2>
                        {subtitle && <div className="mt-1 text-sm text-muted">{subtitle}</div>}
                    </div>
                    <div className="flex items-center gap-1">
                        {headerExtra}
                        <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-slate-100 hover:text-ink" aria-label="Fermer le panneau" tabIndex={behind || closing ? -1 : 0} disabled={closing}>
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
    /** Demande de complément adhésion : cases à cocher + message optionnel. Tableau = liste de choix affichés. */
    requirePieces?: boolean | readonly string[];
    onConfirm: (payload?: any) => Promise<unknown> | void;
};

// Modale de confirmation pour toute action sensible
export function ConfirmDialog({ options, onClose }: { options: ConfirmOptions | null; onClose: () => void }) {
    const [loading, setLoading] = useState(false);
    const [reason, setReason] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [error, setError] = useState("");
    const [piecesError, setPiecesError] = useState("");
    useEffect(() => { setReason(""); setSelected([]); setError(""); setPiecesError(""); }, [options]);
    if (!options) return null;

    const togglePiece = (piece: string) => { setSelected((cur) => (cur.includes(piece) ? cur.filter((p) => p !== piece) : [...cur, piece])); setPiecesError(""); };

    const confirm = async () => {
        if (options.requireReason && !reason.trim()) { setError("Ce champ est obligatoire"); return; }
        if (options.requirePieces) {
            if (selected.length === 0) { setPiecesError("Sélectionnez au moins une pièce manquante."); return; }
            if (selected.includes(AUTRES_PIECES) && !reason.trim()) { setError("Précisez les autres pièces demandées."); return; }
        }
        setLoading(true);
        try {
            if (options.requirePieces) await options.onConfirm({ piecesManquantes: selected, message: reason.trim() || undefined });
            else await options.onConfirm(reason.trim() || undefined);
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
                    <Button variant="secondary" onClick={onClose} disabled={loading}>Annuler</Button>
                    <Button variant={options.danger ? "danger" : "primary"} onClick={confirm} loading={loading} data-autofocus>{options.confirmLabel ?? "Confirmer"}</Button>
                </>
            }
        >
            <div className="flex gap-3">
                {options.danger && (<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"><AlertTriangle className="size-5" aria-hidden /></span>)}
                <div className="flex-1 text-sm text-muted">{options.message}</div>
            </div>
            {options.requireReason && (
                <div className="mt-4">
                    <Textarea label={options.requireReason.label} placeholder={options.requireReason.placeholder} value={reason} onChange={(e) => setReason(e.target.value)} error={error} required rows={3} />
                </div>
            )}
            {options.requirePieces && (() => {
                const choices = Array.isArray(options.requirePieces) ? options.requirePieces : PIECES_COMPLEMENT;
                return (
                <div className="mt-4 space-y-3">
                    <fieldset>
                        <legend className="text-sm font-medium text-slate-900">Pièces manquantes <span className="text-red-600">*</span></legend>
                        <div className="mt-2 space-y-2">
                            {choices.map((piece) => (
                                <label key={piece} className="flex items-start gap-2 text-sm text-slate-700">
                                    <input type="checkbox" className="mt-0.5" checked={selected.includes(piece)} onChange={() => togglePiece(piece)} />
                                    <span>{piece}{piece === AUTRES_PIECES ? <span className="ml-1 text-muted">(préciser ci-dessous)</span> : null}</span>
                                </label>
                            ))}
                        </div>
                        {piecesError && <p className="mt-2 text-sm text-red-600">{piecesError}</p>}
                    </fieldset>
                    <Textarea label="Message (optionnel)" placeholder="Ajoutez un message ou précisez les autres pièces demandées…" value={reason} onChange={(e) => { setReason(e.target.value); setError(""); }} error={error} required={selected.includes(AUTRES_PIECES)} rows={3} />
                </div>
                );
            })()}
        </Modal>
    );
}

// Hook pratique : const { confirm, dialog } = useConfirm();
export function useConfirm() {
    const [options, setOptions] = useState<ConfirmOptions | null>(null);
    return { confirm: setOptions, dialog: <ConfirmDialog options={options} onClose={() => setOptions(null)} /> };
}
