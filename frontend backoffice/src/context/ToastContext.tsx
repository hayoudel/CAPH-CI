import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

type ToastKind = "success" | "error" | "info" | "warning";
type Toast = { id: number; kind: ToastKind; title: string; description?: string };

type ToastApi = {
    success: (title: string, description?: string) => void;
    error: (title: string, description?: string) => void;
    info: (title: string, description?: string) => void;
    warning: (title: string, description?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const ICONS = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
const STYLES = {
    success: "border-l-emerald-600 [&_svg.icon]:text-emerald-600",
    error: "border-l-red-600 [&_svg.icon]:text-red-600",
    info: "border-l-brand-600 [&_svg.icon]:text-brand-600",
    warning: "border-l-accent-500 [&_svg.icon]:text-accent-600",
};

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
    const push = useCallback(
        (kind: ToastKind, title: string, description?: string) => {
            const id = Date.now() + Math.random();
            setToasts((t) => [...t.slice(-3), { id, kind, title, description }]);
            setTimeout(() => dismiss(id), kind === "error" ? 7000 : 4500);
        },
        [dismiss],
    );

    const api: ToastApi = {
        success: (t, d) => push("success", t, d),
        error: (t, d) => push("error", t, d),
        info: (t, d) => push("info", t, d),
        warning: (t, d) => push("warning", t, d),
    };

    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="fixed bottom-4 right-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" role="region" aria-label="Notifications" aria-live="polite">
                {toasts.map((t) => {
                    const Icon = ICONS[t.kind];
                    return (
                        <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={cn("animate-pop flex gap-3 rounded-lg border border-line border-l-4 bg-white p-3.5 shadow-lg", STYLES[t.kind])}>
                            <Icon className="icon mt-0.5 size-5 shrink-0" aria-hidden />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-ink">{t.title}</p>
                                {t.description && <p className="mt-0.5 text-sm text-muted">{t.description}</p>}
                            </div>
                            <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-muted hover:bg-canvas hover:text-ink" aria-label="Fermer la notification">
                                <X className="size-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast doit être utilisé dans ToastProvider");
    return ctx;
};
