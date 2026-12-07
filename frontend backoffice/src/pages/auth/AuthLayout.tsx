import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";

export function AuthLayout({ titre, description, children }: { titre: string; description?: ReactNode; children: ReactNode }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
            <main className="w-full max-w-[420px]">
                <div className="mb-6 flex flex-col items-center text-center">
                    <Logo className="h-24 text-2xl" />
                    <p className="mt-1 text-sm text-muted">Back-office de la Coordination des Associations de Personnes Handicapées de Côte d'Ivoire</p>
                </div>
                <div className="card p-6 sm:p-8">
                    <h1 className="text-xl font-bold">{titre}</h1>
                    {description && <div className="mt-1 text-sm text-muted">{description}</div>}
                    <div className="mt-6">{children}</div>
                </div>
            </main>
        </div>
    );
}
