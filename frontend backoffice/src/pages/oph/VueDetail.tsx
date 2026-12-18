import type { ReactNode } from "react";

/** Détail d'un élément affiché dans un drawer superposé (fermeture via le drawer). */
export function VueDetail({ titre, statut, actions, children }: { titre: string; statut: ReactNode; actions?: ReactNode; onRetour?: () => void; children: ReactNode }) {
    return (
        <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold leading-snug">{titre}</h3>
                    <div className="mt-1">{statut}</div>
                </div>
                {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
            {children}
        </div>
    );
}
