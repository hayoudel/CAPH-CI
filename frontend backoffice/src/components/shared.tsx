import type { ReactNode } from "react";
import { AlertTriangle, FilterX, History, RefreshCw } from "lucide-react";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { apiError } from "@/lib/api";
import { cn } from "@/lib/cn";

export function Page({ titre, description, fil, actions, children }: { titre: string; description?: string; fil?: { label: string; to?: string }[]; actions?: ReactNode; children: ReactNode }) {
    return (
        <>
            <PageHeader title={titre} description={description} actions={actions}>
                {fil && <Breadcrumb items={fil} />}
            </PageHeader>
            {children}
        </>
    );
}

export const FIL_CAPH = { label: "CAPH-CI", to: "/caph-ci" };

export function Barre({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn("flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:flex-wrap sm:items-end", className)}>{children}</div>;
}

/**
 * « Effacer le filtre » : vide la recherche et remet les filtres de la barre à zéro.
 * Toujours visible ; désactivé quand aucun filtre n'est actif.
 */
export function EffacerFiltres({ actif, onClick }: { actif: boolean; onClick: () => void }) {
    return (
        <Button variant="ghost" icon={<FilterX className="size-4" />} onClick={onClick} disabled={!actif} className="self-start sm:self-end">
            Effacer le filtre
        </Button>
    );
}

export function Erreur({ erreur, onRetry }: { erreur: unknown; onRetry?: () => void }) {
    return (
        <EmptyState
            icon={<AlertTriangle className="size-6" />}
            title="Chargement impossible"
            description={apiError(erreur).message}
            action={onRetry && <Button variant="secondary" icon={<RefreshCw className="size-4" />} onClick={onRetry}>Réessayer</Button>}
        />
    );
}

/** Avertissement affiché quand un contenu ancien utilise une valeur de référentiel désactivée. */
export function ValeurHistorique({ visible, libelle }: { visible: boolean; libelle: string }) {
    if (!visible) return null;
    return (
        <p className="flex items-start gap-1.5 rounded-md bg-accent-50 px-2.5 py-1.5 text-[13px] text-accent-700">
            <History className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>Valeur historique : « {libelle} » a été désactivée dans les référentiels. Vous pouvez la conserver ou choisir une valeur active.</span>
        </p>
    );
}

export function Grille({ children, cols = 2 }: { children: ReactNode; cols?: 1 | 2 | 3 | 4 }) {
    return <div className={cn("grid gap-4", cols === 2 && "sm:grid-cols-2", cols === 3 && "sm:grid-cols-2 md:grid-cols-3", cols === 4 && "sm:grid-cols-2 md:grid-cols-4")}>{children}</div>;
}

export const versId = (v: string) => (v === "" ? null : Number(v));
export const versChaine = (v?: number | null) => (v == null ? "" : String(v));
