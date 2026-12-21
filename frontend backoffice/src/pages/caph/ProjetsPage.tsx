import { useState } from "react";
import { Archive, Eye, FilePen, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { STATUTS } from "@/constants";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useFormulaire } from "@/hooks/useFormulaire";
import { nomOrganisation, useOrganisations, useReferentiels } from "@/hooks/useReferentiels";
import { fileUrl } from "@/lib/api";
import { formatDate, formatFCFA, toInputDate } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState } from "@/components/ui/Feedback";
import { Checkbox, Input, MultiSelect, SearchInput, Select, Textarea } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Menu } from "@/components/ui/Menu";
import { Modal, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Barre, EffacerFiltres, Erreur, FIL_CAPH, Grille, Page, ValeurHistorique, versChaine, versId } from "@/components/shared";
import type { Projet, StatutProjet, StatutPublication } from "@/types";

type PartOpt = { id: number; nom: string; sigle: string | null };
const ANNEES = Array.from({ length: 8 }, (_, i) => String(new Date().getFullYear() + 1 - i)).map((a) => ({ value: a, label: a }));

export default function ProjetsPage() {
    const [q, setQ] = useState("");
    const [filtres, setFiltres] = useState({ statut: "", etat: "", domaineId: "", regionId: "", annee: "", partenaireId: "", publicCibleId: "", organisation: "" });
    const [page, setPage] = useState(1);
    const [edition, setEdition] = useState<Projet | "nouveau" | null>(null);
    const [apercu, setApercu] = useState<Projet | null>(null);
    const dq = q; // délai de saisie géré par SearchInput
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const { data: partenaires } = useDonnee<PartOpt[]>("/admin/partners/options");
    const { data, isLoading, error, refetch } = useListe<Projet>("/admin/projects", { q: dq, ...filtres, page });
    const action = useAction(["/admin/projects"]);
    const { confirm, dialog } = useConfirm();
    const filtre = (cle: keyof typeof filtres) => (e: React.ChangeEvent<HTMLSelectElement>) => (setFiltres((f) => ({ ...f, [cle]: e.target.value })), setPage(1));

    const publication = (p: Projet, quoi: "publish" | "draft" | "archive") =>
        action.mutate({ method: "post", path: `/admin/projects/${p.id}/${quoi}`, succes: { publish: "Projet publié", draft: "Projet repassé en brouillon", archive: "Projet archivé" }[quoi] });

    return (
        <Page titre="Projets & Programmes" fil={[FIL_CAPH, { label: "Projets & Programmes" }]} actions={<Button icon={<Plus className="size-4" />} onClick={() => setEdition("nouveau")}>Nouveau projet</Button>}>
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} className="sm:w-64" label="Rechercher un projet" />
                    <Select label="Domaine" options={refs.domainesFiltre} placeholder="Tous" value={filtres.domaineId} onChange={filtre("domaineId")} className="sm:w-52" />
                    <Select searchable aucunResultat="Aucune région ne correspond à" label="Région" options={refs.pourFiltre("REGION")} placeholder="Toutes" value={filtres.regionId} onChange={filtre("regionId")} className="sm:w-48" />
                    <Select label="Année" options={ANNEES} placeholder="Toutes" value={filtres.annee} onChange={filtre("annee")} className="sm:w-28" />
                    <Select label="Public cible" options={refs.pourFiltre("PUBLIC_CIBLE")} placeholder="Tous" value={filtres.publicCibleId} onChange={filtre("publicCibleId")} className="sm:w-48" />
                    <Select label="Partenaire" options={(partenaires ?? []).map((p) => ({ value: String(p.id), label: p.sigle ?? p.nom }))} placeholder="Tous" value={filtres.partenaireId} onChange={filtre("partenaireId")} className="sm:w-44" />
                    <Select label="Organisation" options={orgs.filtre} placeholder="Toutes" value={filtres.organisation} onChange={filtre("organisation")} className="sm:w-44" />
                    <Select label="État" options={STATUTS.projet} placeholder="Tous" value={filtres.etat} onChange={filtre("etat")} className="sm:w-40" />
                    <Select label="Publication" options={STATUTS.publication} placeholder="Toutes" value={filtres.statut} onChange={filtre("statut")} className="sm:w-40" />
                    <EffacerFiltres actif={!!q || Object.values(filtres).some(Boolean)} onClick={() => { setQ(""); setFiltres({ statut: "", etat: "", domaineId: "", regionId: "", annee: "", partenaireId: "", publicCibleId: "", organisation: "" }); setPage(1); }} />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Projet>
                        caption="Projets et programmes"
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={setApercu}
                        empty={<EmptyState title="Aucun projet" description="Créez un projet ou modifiez les filtres." />}
                        columns={[
                            { key: "titre", header: "Projet", render: (p) => <span className="font-medium">{p.titre}</span> },
                            { key: "dom", header: "Domaine", hideOnMobile: true, render: (p) => p.domaine?.titre ?? "—" },
                            { key: "zone", header: "Zone", hideOnMobile: true, render: (p) => [p.zone, p.region?.libelle].filter(Boolean).join(", ") || "—" },
                            { key: "periode", header: "Période", hideOnMobile: true, render: (p) => `${formatDate(p.dateDebut)} → ${formatDate(p.dateFin)}` },
                            { key: "etat", header: "État", render: (p) => <StatusBadge options={STATUTS.projet} value={p.statut} /> },
                            { key: "pub", header: "Publication", render: (p) => <StatusBadge options={STATUTS.publication} value={p.statutPublication} /> },
                        ]}
                        rowActions={(p) => (
                            <Menu
                                label={`Actions pour « ${p.titre} »`}
                                items={[
                                    { label: "Aperçu", icon: <Eye className="size-4" />, onClick: () => setApercu(p) },
                                    { label: "Modifier", icon: <Pencil className="size-4" />, onClick: () => setEdition(p) },
                                    { label: "Publier", icon: <Send className="size-4" />, onClick: () => publication(p, "publish"), hidden: p.statutPublication === "PUBLIEE" },
                                    { label: "Repasser en brouillon", icon: <FilePen className="size-4" />, onClick: () => publication(p, "draft"), hidden: p.statutPublication === "BROUILLON" },
                                    { label: "Archiver", icon: <Archive className="size-4" />, onClick: () => publication(p, "archive"), hidden: p.statutPublication === "ARCHIVEE" },
                                    "separator",
                                    {
                                        label: "Supprimer", icon: <Trash2 className="size-4" />, danger: true,
                                        onClick: () => confirm({ title: "Supprimer le projet", message: <>« {p.titre} » sera définitivement supprimé.</>, danger: true, confirmLabel: "Supprimer", onConfirm: () => action.mutateAsync({ method: "delete", path: `/admin/projects/${p.id}`, succes: "Projet supprimé" }) }),
                                    },
                                ]}
                            />
                        )}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
            </Card>
            {edition && <FormulaireProjet projet={edition === "nouveau" ? null : edition} partenaires={partenaires ?? []} onClose={() => setEdition(null)} />}
            {apercu && (
                <Modal open onClose={() => setApercu(null)} size="lg" title={apercu.titre} footer={<><Button variant="secondary" onClick={() => setApercu(null)}>Fermer</Button><Button icon={<Pencil className="size-4" />} onClick={() => (setEdition(apercu), setApercu(null))}>Modifier</Button></>}>
                    {apercu.imageUrl && <img src={fileUrl(apercu.imageUrl)} alt="" className="mb-4 max-h-64 w-full rounded-lg object-cover" />}
                    <dl className="divide-y divide-line">
                        <InfoRow label="Organisation">{nomOrganisation(apercu.adherent)}</InfoRow>
                        <InfoRow label="Domaine">{apercu.domaine?.titre}</InfoRow>
                        <InfoRow label="Zone">{[apercu.zone, apercu.region?.libelle].filter(Boolean).join(", ") || "—"}</InfoRow>
                        <InfoRow label="Bénéficiaires">{[apercu.beneficiaires, apercu.publicCible?.libelle].filter(Boolean).join(" — ") || "—"}</InfoRow>
                        <InfoRow label="Période">{`${formatDate(apercu.dateDebut)} → ${formatDate(apercu.dateFin)}`}</InfoRow>
                        <InfoRow label="Budget">{formatFCFA(apercu.budget)}</InfoRow>
                        <InfoRow label="Partenaires">{apercu.partenaires.map((x) => x.partenaire.sigle ?? x.partenaire.nom).join(", ") || "—"}</InfoRow>
                    </dl>
                    {[["Présentation", apercu.presentation], ["Objectifs", apercu.objectifs], ["Activités", apercu.activites], ["Résultats", apercu.resultats]].map(([t, v]) => v ? <div key={t} className="mt-4"><h3 className="font-semibold">{t}</h3><p className="mt-1 whitespace-pre-line text-sm">{v}</p></div> : null)}
                </Modal>
            )}
            {dialog}
        </Page>
    );
}

function FormulaireProjet({ projet: p, partenaires, onClose }: { projet: Projet | null; partenaires: PartOpt[]; onClose: () => void }) {
    const refs = useReferentiels();
    const orgs = useOrganisations();
    const action = useAction(["/admin/projects"]);
    const f = useFormulaire({
        titre: p?.titre ?? "", resume: p?.resume ?? "", presentation: p?.presentation ?? "", objectifs: p?.objectifs ?? "", activites: p?.activites ?? "",
        resultats: p?.resultats ?? "", beneficiaires: p?.beneficiaires ?? "", publicCibleId: versChaine(p?.publicCibleId), domaineId: versChaine(p?.domaineId),
        regionId: versChaine(p?.regionId), zone: p?.zone ?? "", dateDebut: toInputDate(p?.dateDebut), dateFin: toInputDate(p?.dateFin),
        budget: p?.budget != null ? String(p.budget) : "", imageUrl: p?.imageUrl ?? "", statut: (p?.statut ?? "EN_PREPARATION") as StatutProjet,
        statutPublication: (p?.statutPublication ?? "BROUILLON") as StatutPublication, misEnAvant: p?.misEnAvant ?? false,
        adherentId: versChaine(p?.adherentId), partenaireIds: (p?.partenaires ?? []).map((x) => String(x.partenaireId)),
    });
    const v = f.valeurs;

    const enregistrer = async () => {
        const ok = await f.soumettre(
            () => {
                const corps = {
                    ...v, titre: v.titre.trim(), publicCibleId: versId(v.publicCibleId), domaineId: versId(v.domaineId), regionId: versId(v.regionId),
                    dateDebut: v.dateDebut || null, dateFin: v.dateFin || null, budget: v.budget === "" ? null : Number(v.budget), imageUrl: v.imageUrl || null,
                    adherentId: versId(v.adherentId), partenaireIds: v.partenaireIds.map(Number),
                };
                return p
                    ? action.mutateAsync({ method: "patch", path: `/admin/projects/${p.id}`, data: corps, succes: "Projet enregistré", silencieux: true })
                    : action.mutateAsync({ method: "post", path: "/admin/projects", data: corps, succes: "Projet créé", silencieux: true });
            },
            () => ({
                titre: v.titre.trim().length < 3 ? "Le titre doit contenir au moins 3 caractères." : "",
                domaineId: !v.domaineId ? "Choisissez un domaine d'intervention." : "",
                regionId: !v.regionId ? "Choisissez une région." : "",
                publicCibleId: !v.publicCibleId ? "Choisissez le public cible." : "",
                dateDebut: !v.dateDebut ? "La date de début est obligatoire." : "",
                dateFin: !v.dateFin ? "La date de fin est obligatoire." : v.dateFin < v.dateDebut ? "La date de fin ne peut pas être antérieure à la date de début." : "",
                resume: !v.resume.trim() ? "Le résumé est obligatoire." : "",
                budget: v.budget !== "" && !(Number(v.budget) >= 0 && Number.isInteger(Number(v.budget))) ? "Montant entier en FCFA." : "",
            }),
        );
        if (ok) onClose();
    };

    return (
        <Modal open onClose={onClose} size="xl" title={p ? "Modifier le projet" : "Nouveau projet"} footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={enregistrer} loading={action.isPending}>Enregistrer</Button></>}>
            {f.erreurGlobale && <Alert kind="error" className="mb-4">{f.erreurGlobale}</Alert>}
            <div className="grid gap-5 lg:grid-cols-2">
                <section className="card space-y-4 p-4" aria-labelledby="pg-infos">
                    <h3 id="pg-infos" className="font-semibold">Informations générales</h3>
                    <Input label="Titre" required value={v.titre} onChange={(e) => f.set("titre", e.target.value)} error={f.erreurs.titre} data-autofocus />
                    <div className="space-y-1.5">
                        <Select label="Domaine d'intervention" required options={refs.domainesSaisie(p?.domaineId)} placeholder="Choisir…" value={v.domaineId} onChange={(e) => f.set("domaineId", e.target.value)} error={f.erreurs.domaineId} />
                        <ValeurHistorique visible={!!p?.domaineId && String(p.domaineId) === v.domaineId && refs.domaineInactif(p.domaineId)} libelle={p?.domaine?.titre ?? ""} />
                    </div>
                    <Grille>
                        <Select searchable aucunResultat="Aucune région ne correspond à" label="Région" options={refs.pourSaisie("REGION", p?.regionId)} placeholder="Choisir…" required value={v.regionId} onChange={(e) => f.set("regionId", e.target.value)} error={f.erreurs.regionId} />
                        <Input label="Zone d'intervention" value={v.zone} onChange={(e) => f.set("zone", e.target.value)} placeholder="Ex. : Bouaké, Sakassou" />
                    </Grille>
                    <Grille>
                        <Input label="Bénéficiaires" value={v.beneficiaires} onChange={(e) => f.set("beneficiaires", e.target.value)} placeholder="Ex. : 500 jeunes handicapés" />
                        <Select label="Public cible" required options={refs.pourSaisie("PUBLIC_CIBLE", p?.publicCibleId)} placeholder="Choisir…" value={v.publicCibleId} onChange={(e) => f.set("publicCibleId", e.target.value)} error={f.erreurs.publicCibleId} />
                    </Grille>
                    <Grille>
                        <Input type="date" label="Date de début" required value={v.dateDebut} onChange={(e) => f.set("dateDebut", e.target.value)} error={f.erreurs.dateDebut} />
                        <Input type="date" label="Date de fin" required value={v.dateFin} min={v.dateDebut || undefined} onChange={(e) => f.set("dateFin", e.target.value)} error={f.erreurs.dateFin} />
                    </Grille>
                    <Input label="Budget (FCFA)" inputMode="numeric" value={v.budget} onChange={(e) => f.set("budget", e.target.value.replace(/[^\d]/g, ""))} error={f.erreurs.budget} help={v.budget ? formatFCFA(Number(v.budget)) : undefined} />
                    <MultiSelect label="Partenaires" options={partenaires.map((x) => ({ value: String(x.id), label: x.sigle ? `${x.nom} (${x.sigle})` : x.nom }))} value={v.partenaireIds} onChange={(ids) => f.set("partenaireIds", ids)} />
                    <Textarea label="Objectifs" value={v.objectifs} onChange={(e) => f.set("objectifs", e.target.value)} rows={3} />
                    <Textarea label="Activités" value={v.activites} onChange={(e) => f.set("activites", e.target.value)} rows={3} />
                    <Textarea label="Résultats" value={v.resultats} onChange={(e) => f.set("resultats", e.target.value)} rows={3} />
                </section>
                <section className="card space-y-4 p-4" aria-labelledby="pg-pub">
                    <h3 id="pg-pub" className="font-semibold">Présentation et publication</h3>
                    <Textarea label="Résumé" required value={v.resume} onChange={(e) => f.set("resume", e.target.value)} error={f.erreurs.resume} rows={2} maxLength={500} showCount />
                    <Textarea label="Présentation" value={v.presentation} onChange={(e) => f.set("presentation", e.target.value)} rows={6} />
                    <Select label="Organisation" options={orgs.options} value={v.adherentId} onChange={(e) => f.set("adherentId", e.target.value)} />
                    <div className="space-y-2">
                        <p className="text-[13px] font-semibold">Photo principale</p>
                        {v.imageUrl ? (
                            <div className="flex items-start gap-3">
                                <img src={fileUrl(v.imageUrl)} alt="Photo principale du projet" className="h-24 w-36 rounded-lg border border-line object-cover" />
                                <Button variant="ghost" size="sm" onClick={() => f.set("imageUrl", "")}>Retirer</Button>
                            </div>
                        ) : (
                            <FileDropzone compact accept="image/jpeg,image/png,image/webp" onUploaded={(x) => f.set("imageUrl", x.url)} />
                        )}
                    </div>
                    <Grille>
                        <Select label="État du projet" options={STATUTS.projet} value={v.statut} onChange={(e) => f.set("statut", e.target.value as StatutProjet)} />
                        <Select label="Publication" options={STATUTS.publication.filter((s) => s.value !== "PLANIFIEE")} value={v.statutPublication} onChange={(e) => f.set("statutPublication", e.target.value as StatutPublication)} />
                    </Grille>
                    <Checkbox label="Projet phare (mis en avant sur l'accueil)" checked={v.misEnAvant} onChange={(c) => f.set("misEnAvant", c)} />
                </section>
            </div>
        </Modal>
    );
}
