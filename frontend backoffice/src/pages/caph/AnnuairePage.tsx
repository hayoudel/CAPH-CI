import { useState } from "react";
import { Lock } from "lucide-react";
import { STATUTS } from "@/constants";
import { useListe } from "@/hooks/useApi";
import { useReferentiels } from "@/hooks/useReferentiels";
import { StatusBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyState } from "@/components/ui/Feedback";
import { SearchInput, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Page } from "@/components/shared";
import type { FicheOph } from "@/types";
import { FicheOphDrawer } from "../oph/FicheOphDrawer";

export default function AnnuairePage() {
    const [q, setQ] = useState("");
    const [regionId, setRegionId] = useState("");
    const [typeHandicapId, setTypeHandicapId] = useState("");
    const [page, setPage] = useState(1);
    const [fiche, setFiche] = useState<number | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const { data, isLoading, error, refetch } = useListe<FicheOph>("/admin/directory", { q: dq, regionId, typeHandicapId, page });

    return (
        <Page
            titre="Annuaire OPH"
            fil={[FIL_CAPH, { label: "Annuaire OPH" }]}
            description="Fiches des organisations affiliées, en consultation. Les fiches sont tenues à jour par les OPH depuis l'espace membres."
            actions={<span className="inline-flex items-center gap-1.5 text-sm text-muted"><Lock className="size-4" aria-hidden />Lecture seule</span>}
        >
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Nom, sigle, ville, domaine…" className="sm:w-72" label="Rechercher une OPH" />
                    <Select searchable aucunResultat="Aucune région ne correspond à" label="Région" options={refs.pourFiltre("REGION")} placeholder="Toutes" value={regionId} onChange={(e) => (setRegionId(e.target.value), setPage(1))} className="sm:w-56" />
                    <Select label="Type de handicap" options={refs.pourFiltre("TYPE_HANDICAP")} placeholder="Tous" value={typeHandicapId} onChange={(e) => (setTypeHandicapId(e.target.value), setPage(1))} className="sm:w-60" />
                    <EffacerFiltres actif={!!(q || regionId || typeHandicapId)} onClick={() => { setQ(""); setRegionId(""); setTypeHandicapId(""); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<FicheOph>
                        caption="Annuaire des OPH"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={(o) => setFiche(o.id)}
                        empty={<EmptyState title="Aucune organisation" description="Aucune OPH ne correspond à ces critères." />}
                        columns={[
                            { key: "nom", header: "Organisation", render: (o) => <span className="font-medium">{o.denomination}{o.sigle && <span className="text-muted"> ({o.sigle})</span>}</span> },
                            { key: "loc", header: "Localisation", render: (o) => [o.ville, o.region?.libelle].filter(Boolean).join(", ") || "—" },
                            { key: "dom", header: "Domaine d'intervention", hideOnMobile: true, render: (o) => o.domaineZoneIntervention ?? "—" },
                            { key: "resp", header: "Responsable", hideOnMobile: true, render: (o) => o.representantNom ?? "—" },
                            { key: "contact", header: "Coordonnées", hideOnMobile: true, render: (o) => [o.telephone, o.email].filter(Boolean).join(" · ") || "—" },
                            { key: "statut", header: "Statut", render: (o) => <StatusBadge options={STATUTS.adherent} value={o.statut} /> },
                        ]}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            <FicheOphDrawer id={fiche} onClose={() => setFiche(null)} />
        </Page>
    );
}
