import { useMemo, useState } from "react";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react";
import { peutModifier } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Input, SearchInput, Textarea } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Page } from "@/components/shared";
import { IconeNommee, IconPicker, iconeSuggeree } from "@/components/IconPicker";
import type { Domaine } from "@/types";

/** Domaines d'intervention affichés sur le site (page d'accueil et pages « Nos actions »). API : /admin/domains. */
export default function DomainesPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "domaines");
    const [q, setQ] = useState("");
    const [edition, setEdition] = useState<Domaine | "nouveau" | null>(null);
    const { data, isLoading, error, refetch } = useDonnee<Domaine[]>("/admin/domains");
    const action = useAction(["/admin/domains"]);
    const { confirm, dialog } = useConfirm();
    const lignes = useMemo(() => {
        const t = q.trim().toLowerCase();
        // Les plus récents en premier (identifiant auto-incrémenté = ordre de création)
        return [...(data ?? [])].sort((x, y) => y.id - x.id).filter((d) => !t || `${d.titre} ${d.resume ?? ""}`.toLowerCase().includes(t));
    }, [data, q]);

    return (
        <Page titre="Domaines d'intervention" fil={[FIL_CAPH, { label: "Domaines" }]} actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Ajouter un domaine</Button>}>
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={setQ} className="sm:w-72" label="Rechercher un domaine" />
                    <EffacerFiltres actif={!!q} onClick={() => { setQ(""); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Domaine>
                        caption="Domaines d'intervention"
                        loading={isLoading}
                        rows={lignes}
                        empty={<EmptyState title="Aucun domaine" />}
                        columns={[
                            { key: "ordre", header: "N°", className: "w-14", render: (d) => <span className="font-mono text-xs text-muted">{String(d.ordre).padStart(2, "0")}</span> },
                            { key: "titre", header: "Domaine", render: (d) => (
                                <span className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><IconeNommee nom={d.icone} className="size-4" /></span>
                                    <span className="font-medium">{d.titre}</span>
                                </span>
                            ) },
                            { key: "resume", header: "Résumé", hideOnMobile: true, render: (d) => <span className="line-clamp-2 text-sm text-muted">{d.resume || <em>Aucun résumé</em>}</span> },
                            { key: "statut", header: "Statut", render: (d) => <Badge tone={d.actif ? "green" : "neutral"} dot>{d.actif ? "Actif" : "Archivé"}</Badge> },
                        ]}
                        rowActions={(d) =>
                            gestion && (
                                <div className="flex items-center justify-end">
                                    <Menu
                                        label={`Actions pour « ${d.titre} »`}
                                        items={[
                                            { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(d) },
                                            { label: "Archiver", icon: <Archive className="size-4" />, hidden: !d.actif, onClick: () => action.mutate({ method: "post", path: `/admin/domains/${d.id}/deactivate`, succes: "Domaine archivé : il n'est plus affiché sur le site" }) },
                                            { label: "Réactiver", icon: <ArchiveRestore className="size-4" />, hidden: d.actif, onClick: () => action.mutate({ method: "post", path: `/admin/domains/${d.id}/reactivate`, succes: "Domaine réactivé" }) },
                                            "separator",
                                            { label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, onClick: () => confirm({ title: "Supprimer le domaine", message: <>« {d.titre} » sera définitivement supprimé. Si des actualités ou des projets l'utilisent, la suppression sera refusée : archivez-le plutôt.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/domains/${d.id}`, succes: "Domaine supprimé" }) }) },
                                        ]}
                                    />
                                </div>
                            )
                        }
                    />
                )}
            </Card>
            {edition && <FormulaireDomaine d={edition === "nouveau" ? null : edition} existants={(data ?? []).map((x) => x.titre)} onClose={() => setEdition(null)} />}
            {dialog}
        </Page>
    );
}

function FormulaireDomaine({ d, existants, onClose }: { d: Domaine | null; existants: string[]; onClose: () => void }) {
    const action = useAction(["/admin/domains"]);
    const f = useFormulaire({ titre: d?.titre ?? "", resume: d?.resume ?? "", contenu: d?.contenu ?? "", icone: d?.icone ?? "" });
    const v = f.valeurs;
    const [iconeChoisie, setIconeChoisie] = useState(!!d?.icone);
    const titre = (t: string) => {
        f.set("titre", t);
        // Proposition automatique tant que l'admin n'a pas choisi lui-même une icône
        if (!iconeChoisie) f.set("icone", iconeSuggeree(t) ?? "");
    };
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = { titre: v.titre.trim(), resume: v.resume.trim(), contenu: v.contenu, icone: v.icone || undefined };
                return d
                    ? action.mutateAsync({ method: "patch", path: `/admin/domains/${d.id}`, data: corps, succes: "Domaine enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/domains", data: corps, succes: "Domaine ajouté", silencieux: true });
            },
            () => ({
                titre: !v.titre.trim() ? "Le titre est obligatoire."
                    : existants.some((x) => x.toLowerCase() === v.titre.trim().toLowerCase() && x.toLowerCase() !== d?.titre.toLowerCase()) ? "Ce domaine existe déjà." : "",
                resume: v.resume.trim().length < 10 ? "Le résumé est obligatoire (10 caractères minimum)." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal open onClose={onClose} size="lg" title={d ? "Modifier le domaine" : "Ajouter un domaine"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => titre(e.target.value)} error={f.erreurs.titre} maxLength={120} data-autofocus />
                <Textarea label="Résumé" required rows={3} maxLength={500} help="Affiché sur les cartes du site (500 caractères maximum)." value={v.resume} onChange={(e) => f.set("resume", e.target.value)} error={f.erreurs.resume} />
                <IconPicker value={v.icone} onChange={(cle) => (setIconeChoisie(true), f.set("icone", cle))} />
                <Textarea label="Contenu de la page" rows={6} help="Texte détaillé de la page du domaine sur le site." value={v.contenu} onChange={(e) => f.set("contenu", e.target.value)} />
            </div>
        </Modal>
    );
}
