import { useState } from "react";
import { Archive, ArchiveRestore, Eye, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { peutModifier, STATUTS, TYPES } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { formatDate, formatDateTime, formatSize } from "@/lib/format";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState, ProgressBar } from "@/components/ui/Feedback";
import { Input, RadioGroup, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Menu } from "@/components/ui/Menu";
import { Drawer, Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Segmented } from "@/components/ui/Tabs";
import { Barre, EffacerFiltres, Erreur, Page, versChaine } from "@/components/shared";
import type { CibleCommunication, Communication, CommunicationDetail, FichierEnvoye } from "@/types";

const nomMembre = (a?: { sigle: string | null; denomination: string | null } | null) => a?.sigle ?? a?.denomination ?? "Membre";

const destinataires = (c: Communication) => {
    if (c.cible === "DELEGATION") return `Délégation ${c.delegation?.nom ?? ""}`.trim();
    if (c.cible !== "ADHERENT") return "Tous les membres";
    const membres = c.adherents?.length ? c.adherents.map((x) => x.adherent) : c.adherent ? [c.adherent] : [];
    return membres.length === 1 ? nomMembre(membres[0]) : `${membres.length} membres`;
};

/** Communications internes envoyées aux comptes de l'espace membres, avec suivi de lecture. */
export default function CommunicationsPage() {
    const { user } = useAuth();
    const gestion = peutModifier(user, "communications");
    const [vue, setVue] = useState<"actives" | "archivees">("actives");
    const [q, setQ] = useState("");
    const [cible, setCible] = useState("");
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Communication | "nouvelle" | null>(null);
    const [detail, setDetail] = useState<number | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const { data, isLoading, error, refetch } = useListe<Communication>("/admin/communications", { q: dq, cible, archivees: vue === "archivees" ? "true" : "", page });
    const action = useAction(["/admin/communications"]);
    const { confirm, dialog } = useConfirm();

    return (
        <Page
            titre="Communications"
            description="Messages adressés aux membres : ils les reçoivent dans leur espace et par e-mail."
            actions={gestion && <Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouvelle")}>Nouvelle communication</Button>}
        >
            <Card padded={false}>
                <Barre>
                    <Segmented label="Affichage" value={vue} onChange={(v) => (setVue(v), setPage(1))} options={[{ value: "actives", label: "Diffusées" }, { value: "archivees", label: "Archivées" }]} />
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-64" label="Rechercher une communication" />
                    <Select label="Destinataires" options={TYPES.cible} placeholder="Tous" value={cible} onChange={(e) => (setCible(e.target.value), setPage(1))} className="sm:w-48" />
                    <EffacerFiltres actif={!!(q || cible)} onClick={() => { setQ(""); setCible(""); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Communication>
                        caption="Communications"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={(c) => setDetail(c.id)}
                        empty={<EmptyState title={vue === "archivees" ? "Aucune communication archivée" : "Aucune communication"} description={gestion && vue === "actives" ? "Utilisez « Nouvelle communication » pour écrire aux membres." : undefined} />}
                        columns={[
                            { key: "titre", header: "Communication", render: (c) => <span className="font-medium">{c.titre}{c.pieceJointeUrl && <FileText className="ml-1 inline size-3.5 text-muted" aria-label="Avec pièce jointe" />}</span> },
                            { key: "dest", header: "Destinataires", hideOnMobile: true, render: (c) => <Badge tone={c.cible === "TOUS" ? "blue" : "violet"}>{destinataires(c)}</Badge> },
                            { key: "date", header: "Diffusée le", hideOnMobile: true, render: (c) => formatDateTime(c.publieeLe) },
                            { key: "lus", header: "Lectures", render: (c) => `${c._count.lectures}` },
                        ]}
                        rowActions={(c) => (
                            <div className="flex items-center justify-end gap-1">
                                <Menu
                                    label={`Actions pour « ${c.titre} »`}
                                    items={[
                                        { label: "Voir le suivi de lecture", icon: <Eye className="size-4" />, onClick: () => setDetail(c.id) },
                                        { label: "Modifier", icon: <Pencil className="size-4" />, hidden: !gestion, onClick: () => setEdition(c) },
                                        { label: "Archiver", icon: <Archive className="size-4" />, hidden: !gestion || !!c.archiveeLe, onClick: () => action.mutate({ method: "post", path: `/admin/communications/${c.id}/archive`, succes: "Communication archivée : elle n'est plus visible des membres" }) },
                                        { label: "Restaurer", icon: <ArchiveRestore className="size-4" />, hidden: !gestion || !c.archiveeLe, onClick: () => action.mutate({ method: "post", path: `/admin/communications/${c.id}/restore`, succes: "Communication restaurée" }) },
                                        "separator",
                                        {
                                            label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true, hidden: !gestion,
                                            onClick: () => confirm({ title: "Supprimer la communication", message: <>« {c.titre} » et son suivi de lecture seront définitivement supprimés.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/communications/${c.id}`, succes: "Communication supprimée" }) }),
                                        },
                                    ]}
                                />
                            </div>
                        )}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            {edition && <FormulaireCommunication c={edition === "nouvelle" ? null : edition} onClose={() => setEdition(null)} />}
            <SuiviLecture id={detail} onClose={() => setDetail(null)} />
            {dialog}
        </Page>
    );
}

function FormulaireCommunication({ c, onClose }: { c: Communication | null; onClose: () => void }) {
    const action = useAction(["/admin/communications"]);
    const { data: delegations } = useDonnee<{ id: number; nom: string }[]>("/admin/delegations/options");
    const [fichier, setFichier] = useState<FichierEnvoye | null>(null);
    const [retirerFichier, setRetirerFichier] = useState(false);
    const f = useFormulaire({
        titre: c?.titre ?? "", contenu: c?.contenu ?? "", cible: (c?.cible ?? "TOUS") as CibleCommunication,
        delegationId: versChaine(c?.delegationId),
    });
    // Membres ciblés (cible « Nouveaux membres ») : sélection multiple
    const [membres, setMembres] = useState<Record<number, string>>(() => Object.fromEntries((c?.adherents?.length ? c.adherents.map((x) => x.adherent) : c?.adherent ? [c.adherent] : []).map((a) => [a.id, nomMembre(a)])));
    const v = f.valeurs;
    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    titre: v.titre.trim(), contenu: v.contenu.trim(), cible: v.cible,
                    delegationId: v.cible === "DELEGATION" ? Number(v.delegationId) : null,
                    adherentIds: v.cible === "ADHERENT" ? Object.keys(membres).map(Number) : [],
                    ...(fichier ? { pieceJointeUrl: fichier.url } : retirerFichier ? { pieceJointeUrl: null } : {}),
                };
                return c
                    ? action.mutateAsync({ method: "patch", path: `/admin/communications/${c.id}`, data: corps, succes: "Communication modifiée", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/communications", data: corps, succes: "Communication envoyée aux membres", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                contenu: !v.contenu.trim() ? "Le message est obligatoire." : "",
                delegationId: v.cible === "DELEGATION" && !v.delegationId ? "Choisissez la délégation." : "",
                adherentIds: v.cible === "ADHERENT" && !Object.keys(membres).length ? "Sélectionnez au moins un membre." : "",
            }),
        );
        if (ok) onClose();
    };
    return (
        <Modal
            open
            onClose={onClose}
            size="lg"
            title={c ? "Modifier la communication" : "Nouvelle communication"}
            footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>{c ? "Enregistrer" : "Envoyer"}</Button></>}
        >
            <div className="space-y-4">
                {f.erreurGlobale && <Alert kind="error">{f.erreurGlobale}</Alert>}
                {!c && <Alert kind="info">Les comptes membres destinataires la verront dans leur espace et recevront un e-mail.</Alert>}
                <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} />
                <Textarea label="Message" required rows={8} value={v.contenu} onChange={(e) => f.set("contenu", e.target.value)} error={f.erreurs.contenu} />
                <RadioGroup label="Destinataires" name="cible" inline options={TYPES.cible.filter((o) => o.value !== "DELEGATION" || c?.cible === "DELEGATION")} value={v.cible} onChange={(x) => f.set("cible", x as CibleCommunication)} />
                {v.cible === "DELEGATION" && (
                        <Select label="Délégation" required options={(delegations ?? []).map((d) => ({ value: String(d.id), label: d.nom }))} placeholder="Choisir…" value={v.delegationId} onChange={(e) => f.set("delegationId", e.target.value)} error={f.erreurs.delegationId} help="Toutes les OPH rattachées à cette délégation." />
                )}
                {v.cible === "ADHERENT" && <SelecteurMembres selection={membres} onChange={setMembres} error={f.erreurs.adherentIds} />}
                <div className="space-y-1.5">
                    <p className="text-[13px] font-semibold">Pièce jointe (facultatif)</p>
                    {fichier ? (
                        <p className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><FileText className="size-4 text-brand-600" aria-hidden />{fichier.nomFichier} · {formatSize(fichier.taille)}<Button variant="link" className="ml-auto" onClick={() => setFichier(null)}>Retirer</Button></p>
                    ) : c?.pieceJointeUrl && !retirerFichier ? (
                        <p className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><FileText className="size-4 text-brand-600" aria-hidden />Une pièce jointe est déjà associée.<Button variant="link" className="ml-auto" onClick={() => setRetirerFichier(true)}>Retirer</Button></p>
                    ) : (
                        <FileDropzone compact prive accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png" hint="PDF, Word, Excel, PowerPoint ou image — 25 Mo maximum" onUploaded={setFichier} />
                    )}
                </div>
            </div>
        </Modal>
    );
}

/** Derniers adhérents (les plus récents d'abord) à cocher pour cibler la communication ; la recherche retrouve aussi les plus anciens. */
function SelecteurMembres({ selection, onChange, error }: { selection: Record<number, string>; onChange: (s: Record<number, string>) => void; error?: string }) {
    const [q, setQ] = useState("");
    const { data, isLoading } = useDonnee<{ id: number; denomination: string | null; sigle: string | null; nom: string | null; prenoms: string | null; numeroAdherent: string; dateAdhesion: string; ville: string | null }[]>(`/admin/communications/nouveaux-membres?limite=30${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`);
    const ids = Object.keys(selection).map(Number);
    const bascule = (id: number, nom: string) => {
        const suite = { ...selection };
        if (id in suite) delete suite[id]; else suite[id] = nom;
        onChange(suite);
    };
    const visibles = data ?? [];
    const tousCoches = visibles.length > 0 && visibles.every((m) => m.id in selection);
    const toutBasculer = () => {
        const suite = { ...selection };
        visibles.forEach((m) => (tousCoches ? delete suite[m.id] : (suite[m.id] = m.sigle ?? m.denomination ?? (`${m.prenoms ?? ""} ${m.nom ?? ""}`.trim() || "Membre"))));
        onChange(suite);
    };
    return (
        <fieldset className="space-y-2">
            <legend className="text-[13px] font-semibold">Membres destinataires <span className="text-danger">*</span> <span className="font-normal text-muted">· {ids.length} sélectionné{ids.length > 1 ? "s" : ""}</span></legend>
            <div className="flex flex-wrap items-center gap-3">
                <SearchInput value={q} onChange={setQ} className="sm:w-64" label="Rechercher un membre" />
                {visibles.length > 0 && <Button variant="link" onClick={toutBasculer}>{tousCoches ? "Tout décocher" : "Tout cocher"}</Button>}
            </div>
            <ul className="max-h-56 divide-y divide-line overflow-y-auto rounded-lg border border-line" aria-busy={isLoading}>
                {visibles.map((m) => {
                    const nom = m.sigle ?? m.denomination ?? (`${m.prenoms ?? ""} ${m.nom ?? ""}`.trim() || "Membre");
                    return (
                        <li key={m.id}>
                            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                                <input type="checkbox" className="size-4 accent-brand-700" checked={m.id in selection} onChange={() => bascule(m.id, nom)} />
                                <span className="min-w-0 flex-1 text-sm"><span className="font-medium">{m.denomination ?? (nom || "Membre")}</span>{m.sigle && m.denomination && <span className="text-muted"> ({m.sigle})</span>}</span>
                                <span className="shrink-0 text-xs text-muted">{m.ville ? `${m.ville} · ` : ""}adhésion {formatDate(m.dateAdhesion)}</span>
                            </label>
                        </li>
                    );
                })}
                {!isLoading && !visibles.length && <li className="px-3 py-4 text-center text-sm text-muted">Aucun membre trouvé.</li>}
            </ul>
            {error && <p className="text-[13px] font-medium text-red-600" role="alert">{error}</p>}
        </fieldset>
    );
}

function SuiviLecture({ id, onClose }: { id: number | null; onClose: () => void }) {
    const { data: c } = useDonnee<CommunicationDetail>(id ? `/admin/communications/${id}` : null);
    if (!id || !c) return null;
    const pct = c.suivi.destinataires ? Math.round((c.suivi.lus / c.suivi.destinataires) * 100) : 0;
    return (
        <Drawer open onClose={onClose} title={c.titre} subtitle={<StatusBadge options={STATUTS.communication} value={c.archiveeLe ? "ARCHIVEE" : "ACTIVE"} />}>
            <div className="space-y-4 p-5">
                <dl className="divide-y divide-line">
                    <InfoRow label="Destinataires">{destinataires(c)}</InfoRow>
                    <InfoRow label="Diffusée le">{formatDateTime(c.publieeLe)}</InfoRow>
                    <InfoRow label="Auteur">{c.auteur ? `${c.auteur.prenoms} ${c.auteur.nom}` : "—"}</InfoRow>
                </dl>
                <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{c.contenu}</p>
                <div>
                    <h3 className="mb-2 text-sm font-semibold">Suivi de lecture</h3>
                    <ProgressBar value={pct} tone="green" label={`${c.suivi.lus} lu${c.suivi.lus > 1 ? "s" : ""} sur ${c.suivi.destinataires} compte${c.suivi.destinataires > 1 ? "s" : ""} (${pct} %)`} />
                    {c.suivi.comptes.length === 0 ? (
                        <p className="mt-3 text-sm text-muted">Aucun compte membre actif ne correspond à ces destinataires.</p>
                    ) : (
                        <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                            {c.suivi.comptes.map((u) => (
                                <li key={u.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                                    <span className="min-w-0 flex-1 truncate">{u.prenoms} {u.nom} <span className="text-xs text-muted">· {u.adherent?.sigle ?? u.adherent?.denomination ?? ""}</span></span>
                                    {u.lueLe ? <Badge tone="green">Lue le {formatDateTime(u.lueLe)}</Badge> : <Badge tone="neutral">Non lue</Badge>}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </Drawer>
    );
}
