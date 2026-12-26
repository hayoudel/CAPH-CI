import { useState } from "react";
import { Download } from "lucide-react";
import { useDonnee, useListe } from "@/hooks/useApi";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { apiError, clean, downloadFile } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, TableSkeleton } from "@/components/ui/Feedback";
import { Input, Select } from "@/components/ui/Field";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, Page } from "@/components/shared";
import type { EntreeJournal } from "@/types";

type Filtres = { modules: string[]; utilisateurs: { id: number; nom: string }[] };

export default function JournalPage() {
    const toast = useToast();
    const [f, setF] = useState({ userId: "", module: "", action: "", du: "", au: "" });
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [export_, setExport] = useState(false);
    const action = useDebounce(f.action);
    const params = { ...f, action, page, limit };
    const { data: options } = useDonnee<Filtres>("/admin/activity-log/filters");
    const { data, isLoading, error, refetch } = useListe<EntreeJournal>("/admin/activity-log", params);
    const set = (cle: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => (setF((x) => ({ ...x, [cle]: e.target.value })), setPage(1));

    const exporter = async () => {
        setExport(true);
        try {
            // Tous les résultats correspondant aux filtres, pas seulement la page affichée
            await downloadFile("/admin/activity-log/export", clean({ ...f, action }));
        } catch (e) {
            toast.error("Export impossible", apiError(e).message);
        } finally {
            setExport(false);
        }
    };

    return (
        <Page titre="Journal d'activité" description="Actions enregistrées par les utilisateurs : connexions, contenus, validations, référentiels, comptes." actions={<Button variant="secondary" icon={<Download className="size-4" />} onClick={exporter} loading={export_} disabled={!data?.meta.total}>Exporter en CSV ({data?.meta.total ?? 0})</Button>}>
            <Card padded={false}>
                <Barre>
                    <Select label="Utilisateur" options={(options?.utilisateurs ?? []).map((u) => ({ value: String(u.id), label: u.nom }))} placeholder="Tous" value={f.userId} onChange={set("userId")} className="sm:w-56" />
                    <Select label="Module" options={(options?.modules ?? []).map((m) => ({ value: m, label: m }))} placeholder="Tous" value={f.module} onChange={set("module")} className="sm:w-60" />
                    <Input label="Action contient" value={f.action} onChange={set("action")} placeholder="Ex. : Validation" className="sm:w-52" />
                    <Input type="date" label="Du" value={f.du} onChange={set("du")} className="sm:w-40" />
                    <Input type="date" label="Au" value={f.au} min={f.du || undefined} onChange={set("au")} className="sm:w-40" />
                    <EffacerFiltres actif={Object.values(f).some(Boolean)} onClick={() => { setF({ userId: "", module: "", action: "", du: "", au: "" }); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : isLoading && !data ? (
                    <TableSkeleton cols={5} />
                ) : !data?.items.length ? (
                    <EmptyState title="Aucune action" description="Aucune entrée ne correspond à ces filtres." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-sm">
                            <caption className="sr-only">Journal d'activité</caption>
                            <thead>
                                <tr className="border-b border-line bg-slate-50/80 text-left text-[13px] text-muted">
                                    {[ "Horodatage", "Utilisateur", "Module", "Action"].map((h) => <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>)}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {data.items.map((l) => (
                                    <tr key={l.id}>
                                        {/* <td className="px-4 py-2.5 font-mono text-[13px] text-muted">{l.id}</td> */}
                                        <td className="whitespace-nowrap px-4 py-2.5"><time dateTime={l.horodatage}>{formatDateTime(l.horodatage)}</time></td>
                                        <td className="px-4 py-2.5">{l.utilisateurNom}</td>
                                        <td className="px-4 py-2.5">{l.module}</td>
                                        <td className="px-4 py-2.5">{l.action}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <Pagination meta={data?.meta} onPage={setPage} onLimit={(l) => (setLimit(l), setPage(1))} />
            </Card>
        </Page>
    );
}
