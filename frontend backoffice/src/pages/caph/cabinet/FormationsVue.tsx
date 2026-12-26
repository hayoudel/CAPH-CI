import { useState } from "react";
import { Archive, Pencil, Plus, Send, Trash2, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { peutModifier, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { formatDate, formatFCFA, toInputDate } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Checkbox, Input, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, Grille } from "@/components/shared";
import type { CabinetFormation, CabinetService, StatutPublication } from "@/types";

const API = "/admin/consulting/trainings";
const MODALITES = [{ value: "Présentiel", label: "Présentiel" }, { value: "En ligne", label: "En ligne" }, { value: "Hybride", label: "Hybride" }];
const STATUTS_FORMATION = STATUTS.publication.filter((s) => s.value !== "PLANIFIEE");

export function FormationsVue() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "cabinet");
    const [q, setQ] = useState("");
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<CabinetFormation | "nouveau" | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const { data, isLoading, error, refetch } = useListe<CabinetFormation>(API, { q: dq, statut, page });
    const action = useAction([API, "/admin/consulting"]);
    const { confirm, dialog } = useConfirm();
    const navigate = useNavigate();

    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-72" label="Rechercher une formation" />
                <Select label="Statut" options={STATUTS_FORMATION} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-40" />
                {gestion && <Button className="sm:ml-auto" icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter une formation</Button>}
                <EffacerFiltres actif={!!(q || statut)} onClick={() => { setQ(""); setStatut(""); setPage(1); }} />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<CabinetFormation>
                    caption="Formations du cabinet"
                    loading={isLoading}
                    rows={data?.items ?? []}
                    empty={<EmptyState title="Aucune formation" />}
                    columns={[
                        { key: "titre", header: "Formation", render: (x) => <span><span className="font-medium">{x.titre}</span><span className="block text-xs text-muted">{[x.expertise?.titre, x.modalite, x.duree].filter(Boolean).join(" · ") || "—"}</span></span> },
                        { key: "session", header: "Session", hideOnMobile: true, render: (x) => <span className="text-sm">{x.dateSession ? formatDate(x.dateSession) : "À programmer"}{x.lieu && <span className="block text-xs text-muted">{x.lieu}</span>}</span> },
                        { key: "prix", header: "Prix", hideOnMobile: true, render: (x) => (x.prix != null ? formatFCFA(x.prix) : "Sur devis") },
                        { key: "inscrits", header: "Inscriptions", hideOnMobile: true, render: (x) => <span className="text-sm">{x._count.inscriptions}{x.placesMax ? ` / ${x.placesMax}` : ""}{!x.inscriptionOuverte && <span className="block text-xs text-muted">Fermées</span>}</span> },
                        { key: "statut", header: "Statut", render: (x) => <StatusBadge options={STATUTS.publication} value={x.statut} /> },
                    ]}
                    rowActions={(x) => (
                        <div className="flex items-center justify-end">
                            <Menu
                                label={`Actions pour « ${x.titre} »`}
                                items={[
                                    { label: "Voir les inscriptions", icon: <Users className="size-4" />, onClick: () => navigate("/formulaire?onglet=inscription") },
                                    ...(gestion ? [
                                        { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(x) },
                                        { label: "Publier", icon: <Send className="size-4" />, hidden: x.statut === "PUBLIEE", onClick: () => action.mutate({ method: "patch", path: `${API}/${x.id}`, data: { statut: "PUBLIEE" }, succes: "Formation publiée sur le site" }) },
                                        { label: "Archiver", icon: <Archive className="size-4" />, hidden: x.statut === "ARCHIVEE", onClick: () => action.mutate({ method: "patch", path: `${API}/${x.id}`, data: { statut: "ARCHIVEE" }, succes: "Formation archivée" }) },
                                        "separator" as const,
                                        { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => confirm({ title: "Supprimer la formation", message: <>« {x.titre} » sera définitivement supprimée. Si des personnes y sont inscrites, la suppression sera refusée : archivez-la plutôt.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `${API}/${x.id}`, succes: "Formation supprimée" }) }) },
                                    ] : []),
                                ]}
                            />
                        </div>
                    )}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
            {edition && <FormulaireFormation x={edition === "nouveau" ? null : edition} onClose={() => setEdition(null)} />}
            {dialog}
        </>
    );
}

function FormulaireFormation({ x, onClose }: { x: CabinetFormation | null; onClose: () => void }) {
    const action = useAction([API, "/admin/consulting"]);
    const { data: services } = useDonnee<CabinetService[]>("/admin/consulting/services");
    const f = useFormulaire({
        titre: x?.titre ?? "", expertiseId: x?.expertiseId ? String(x.expertiseId) : "", description: x?.description ?? "", duree: x?.duree ?? "",
        publicVise: x?.publicVise ?? "", modalite: x?.modalite ?? "", prix: x?.prix != null ? String(x.prix) : "", dateSession: toInputDate(x?.dateSession),
        lieu: x?.lieu ?? "", inscriptionOuverte: x?.inscriptionOuverte ?? false, placesMax: x?.placesMax ? String(x.placesMax) : "",
        statut: (x?.statut === "PLANIFIEE" ? "BROUILLON" : (x?.statut ?? "BROUILLON")) as StatutPublication,
    });
    const v = f.valeurs;
    const optionsServices = (services ?? []).filter((s) => s.actif || s.id === x?.expertiseId).map((s) => ({ value: String(s.id), label: s.actif ? s.titre : `${s.titre} (archivé)` }));
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    ...v, titre: v.titre.trim(), expertiseId: v.expertiseId ? Number(v.expertiseId) : null, prix: v.prix ? Number(v.prix) : null,
                    placesMax: v.placesMax ? Number(v.placesMax) : null, dateSession: v.dateSession || null,
                };
                return x
                    ? action.mutateAsync({ method: "patch", path: `${API}/${x.id}`, data: corps, succes: "Formation enregistrée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: API, data: corps, succes: "Formation ajoutée", silencieux: true });
            },
            () => ({ titre: v.titre.trim().length < 3 ? "Le titre est obligatoire." : "" }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={x ? "Modifier la formation" : "Ajouter une formation"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} data-autofocus />
                <Grille cols={3}>
                    <Select label="Service" options={optionsServices} placeholder="Aucun" value={v.expertiseId} onChange={(e) => f.set("expertiseId", e.target.value)} />
                    <Select label="Modalité" options={MODALITES} placeholder="Choisir…" value={v.modalite} onChange={(e) => f.set("modalite", e.target.value)} />
                    <Input label="Durée" placeholder="ex. 3 jours" value={v.duree} onChange={(e) => f.set("duree", e.target.value)} />
                    <Input label="Prix (FCFA)" inputMode="numeric" help="Vide = « Sur devis »" value={v.prix} onChange={(e) => f.set("prix", e.target.value.replace(/\D/g, ""))} />
                    <Input label="Date de session" type="date" value={v.dateSession} onChange={(e) => f.set("dateSession", e.target.value)} />
                    <Input label="Lieu" value={v.lieu} onChange={(e) => f.set("lieu", e.target.value)} />
                    <Input label="Public visé" value={v.publicVise} onChange={(e) => f.set("publicVise", e.target.value)} />
                    <Input label="Places maximum" inputMode="numeric" value={v.placesMax} onChange={(e) => f.set("placesMax", e.target.value.replace(/\D/g, ""))} />
                    <Select label="Statut" options={STATUTS_FORMATION} value={v.statut} onChange={(e) => f.set("statut", e.target.value as StatutPublication)} help="Seules les formations publiées sont affichées sur le site." />
                </Grille>
                <Textarea label="Description" rows={4} value={v.description} onChange={(e) => f.set("description", e.target.value)} />
                <Checkbox label="Inscriptions ouvertes sur le site" checked={v.inscriptionOuverte} onChange={(c) => f.set("inscriptionOuverte", c)} />
            </div>
        </Modal>
    );
}
