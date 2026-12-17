import { useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { FIL_CAPH, Page } from "@/components/shared";
import { CatalogueVue } from "./CatalogueVue";
import { DevisVue } from "./DevisVue";
import { FormationsVue } from "./FormationsVue";
import { InfosVue } from "./InfosVue";
import { ServicesVue } from "./ServicesVue";

const ONGLETS = [
    { id: "devis", label: "Devis" },
    { id: "services", label: "Services" },
    { id: "formations", label: "Formations" },
    { id: "catalogue", label: "Catalogue" },
    { id: "cabinet", label: "Cabinet" },
] as const;
type Onglet = (typeof ONGLETS)[number]["id"];

/** Espace CAPH-CI → Cabinet de conseil. API : /admin/consulting/* (+ /admin/documents pour le catalogue). */
export default function CabinetPage() {
    const [params, setParams] = useSearchParams();
    const actif = (ONGLETS.some((o) => o.id === params.get("onglet")) ? params.get("onglet") : "devis") as Onglet;
    return (
        <Page titre="Cabinet de conseil" description="Demandes de devis, services, formations, catalogue et informations affichées sur le site." fil={[FIL_CAPH, { label: "Cabinet de conseil" }]}>
            <Card padded={false}>
                <div className="px-4 pt-2">
                    <Tabs tabs={ONGLETS.map((o) => ({ id: o.id, label: o.label }))} value={actif} onChange={(id) => setParams({ onglet: id })} />
                </div>
                {actif === "devis" && <DevisVue />}
                {actif === "services" && <ServicesVue />}
                {actif === "formations" && <FormationsVue />}
                {actif === "catalogue" && <CatalogueVue />}
                {actif === "cabinet" && <InfosVue />}
            </Card>
        </Page>
    );
}
