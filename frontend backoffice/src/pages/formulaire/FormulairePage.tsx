import { useSearchParams } from "react-router-dom";
import { peutVoir } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useDonnee } from "@/hooks/useApi";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Page } from "@/components/shared";
import { AdhesionsVue } from "./AdhesionsVue";
import { InscriptionsVue, PartenariatsVue } from "./DemandesVues";

type Compteurs = { adhesions: Record<string, number>; partenariats: Record<string, number>; inscriptions: Record<string, number> };

export default function FormulairePage() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const { data: c } = useDonnee<Compteurs>("/admin/forms/counters");
    const onglets = [
        { id: "adhesion", label: "Adhésion", m: "adhesions" as const, count: c ? Object.entries(c.adhesions).filter(([s]) => s !== "DECISION_COMMUNIQUEE").reduce((t, [, n]) => t + n, 0) : undefined },
        { id: "partenariat", label: "Partenariat", m: "partenariats" as const, count: c?.partenariats.NOUVELLE },
        { id: "inscription", label: "Inscription", m: "inscriptions" as const, count: c?.inscriptions.NOUVELLE },
    ].filter((o) => peutVoir(user, o.m));
    const actif = onglets.find((o) => o.id === params.get("onglet"))?.id ?? onglets[0]?.id;

    return (
        <Page titre="Formulaire" description="Demandes reçues depuis le site : adhésions, partenariats et inscriptions.">
            <Card padded={false}>
                <div className="px-4 pt-2">
                    <Tabs tabs={onglets.map((o) => ({ id: o.id, label: o.label, count: o.count || undefined }))} value={actif} onChange={(id) => setParams({ onglet: id })} />
                </div>
                {actif === "adhesion" && <AdhesionsVue />}
                {actif === "partenariat" && <PartenariatsVue />}
                {actif === "inscription" && <InscriptionsVue />}
            </Card>
        </Page>
    );
}
