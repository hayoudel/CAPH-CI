import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Détail d'un élément dans le panneau de l'OPH : retour à la liste, actions, contenu. */
export function VueDetail({ titre, statut, actions, onRetour, children }: { titre: string; statut: ReactNode; actions?: ReactNode; onRetour: () => void; children: ReactNode }) {
    return (
        <div>
            <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-white px-5 py-3">
                <Button variant="ghost" size="sm" icon={<ArrowLeft className="size-4" />} onClick={onRetour}>Retour à la liste</Button>
                {actions && <div className="ml-auto flex flex-wrap gap-2">{actions}</div>}
            </div>
            <div className="space-y-4 p-5">
                <div>
                    <h3 className="text-lg font-semibold leading-snug">{titre}</h3>
                    <div className="mt-1">{statut}</div>
                </div>
                {children}
            </div>
        </div>
    );
}
