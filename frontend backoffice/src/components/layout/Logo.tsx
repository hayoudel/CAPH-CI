import { useState } from "react";
import { cn } from "@/lib/cn";

/** Logo officiel si public/assets/caph-ci-logo.png existe ; sinon le nom CAPH-CI (aucun logo inventé). */
export function Logo({ className, compact, inverse }: { className?: string; compact?: boolean; inverse?: boolean }) {
    const [erreur, setErreur] = useState(false);
    if (!erreur)
        return <img src="/assets/caph-ci-logo-sm.png" alt="CAPH-CI" onError={() => setErreur(true)} className={cn("h-9 w-auto shrink-0 object-contain", className)} />;
    return (
        <span className={cn("font-display font-extrabold tracking-tight", inverse ? "text-white" : "text-brand-800", compact ? "text-sm" : "text-lg", className)}>
            CAPH<span className="text-accent-500">-CI</span>
        </span>
    );
}
