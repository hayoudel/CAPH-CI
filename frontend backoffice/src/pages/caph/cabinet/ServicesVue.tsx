import { useMemo, useState } from "react";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Input, SearchInput, Textarea } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Barre, EffacerFiltres, Erreur } from "@/components/shared";
import { IconeNommee, IconPicker, iconeSuggeree } from "@/components/IconPicker";
import type { CabinetService } from "@/types";

const API = "/admin/consulting/services";

export function ServicesVue() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "cabinet");
    const [q, setQ] = useState("");
    const [edition, setEdition] = useState<CabinetService | "nouveau" | null>(null);
    const { data, isLoading, error, refetch } = useDonnee<CabinetService[]>(API);
    const action = useAction([API, "/admin/consulting"]);
    const { confirm, dialog } = useConfirm();
    const lignes = useMemo(() => {
        const t = q.trim().toLowerCase();
        // Les plus récents en premier (identifiant auto-incrémenté = ordre de création)
        return [...(data ?? [])].sort((x, y) => y.id - x.id).filter((s) => !t || `${s.titre} ${s.description ?? ""}`.toLowerCase().includes(t));
    }, [data, q]);

    return (
        <>
            <Barre>
                <SearchInput value={q} onChange={setQ} className="sm:w-72" label="Rechercher un service" />
                {gestion && <Button className="sm:ml-auto" icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un service</Button>}
                <EffacerFiltres actif={!!q} onClick={() => { setQ(""); }} />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<CabinetService>
                    caption="Services du cabinet"
                    loading={isLoading}
                    rows={lignes}
                    empty={<EmptyState title="Aucun service" />}
                    columns={[
                        { key: "titre", header: "Service", render: (s) => (
                            <span className="flex items-start gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><IconeNommee nom={s.icone} className="size-4" /></span>
                                <span className="font-medium">{s.titre}</span>
                            </span>
                        ) },
                        { key: "description", header: "Description", hideOnMobile: true, render: (s) => <span className="line-clamp-2 text-sm text-muted">{s.description || "—"}</span> },
                        { key: "liens", header: "Utilisation", hideOnMobile: true, render: (s) => <span className="text-sm text-muted">{s._count.formations} formation(s) · {s._count.devis} devis</span> },
                        { key: "statut", header: "Statut", render: (s) => <Badge tone={s.actif ? "green" : "neutral"} dot>{s.actif ? "Actif" : "Archivé"}</Badge> },
                    ]}
                    rowActions={(s) =>
                        gestion && (
                            <div className="flex items-center justify-end">
                                <Menu
                                    label={`Actions pour « ${s.titre} »`}
                                    items={[
                                        { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(s) },
                                        { label: "Archiver", icon: <Archive className="size-4" />, hidden: !s.actif, onClick: () => action.mutate({ method: "post", path: `${API}/${s.id}/archive`, succes: "Service archivé : il n'est plus affiché sur le site" }) },
                                        { label: "Réactiver", icon: <ArchiveRestore className="size-4" />, hidden: s.actif, onClick: () => action.mutate({ method: "post", path: `${API}/${s.id}/reactivate`, succes: "Service réactivé" }) },
                                        "separator",
                                        { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => confirm({ title: "Supprimer le service", message: <>« {s.titre} » sera définitivement supprimé. S'il est lié à des formations ou des devis, la suppression sera refusée : archivez-le plutôt.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `${API}/${s.id}`, succes: "Service supprimé" }) }) },
                                    ]}
                                />
                            </div>
                        )
                    }
                />
            )}
            {edition && <FormulaireService s={edition === "nouveau" ? null : edition} onClose={() => setEdition(null)} />}
            {dialog}
        </>
    );
}

function FormulaireService({ s, onClose }: { s: CabinetService | null; onClose: () => void }) {
    const action = useAction([API, "/admin/consulting"]);
    const f = useFormulaire({ titre: s?.titre ?? "", description: s?.description ?? "", icone: s?.icone ?? "" });
    const v = f.valeurs;
    const [iconeChoisie, setIconeChoisie] = useState(!!s?.icone);
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { titre: v.titre.trim(), description: v.description.trim(), icone: v.icone || null };
                return s
                    ? action.mutateAsync({ method: "patch", path: `${API}/${s.id}`, data: corps, succes: "Service enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: API, data: corps, succes: "Service ajouté", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 2 ? "Le titre est obligatoire." : "",
                description: v.description.trim().length < 10 ? "La description est obligatoire (10 caractères minimum)." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={s ? "Modifier le service" : "Ajouter un service"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} maxLength={160} data-autofocus error={f.erreurs.titre}
                    onChange={(e) => (f.set("titre", e.target.value), !iconeChoisie && f.set("icone", iconeSuggeree(e.target.value) ?? ""))} />
                <Textarea label="Description" required rows={4} value={v.description} onChange={(e) => f.set("description", e.target.value)} error={f.erreurs.description} />
                <IconPicker value={v.icone} onChange={(cle) => (setIconeChoisie(true), f.set("icone", cle))} />
            </div>
        </Modal>
    );
}
