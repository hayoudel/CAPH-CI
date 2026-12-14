import { useState } from "react";
import { CheckCircle2, Download, FileText, MapPin, Paperclip, XCircle } from "lucide-react";
import { peutValider, peutVoir, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useToast } from "@/context/ToastContext";
import { apiError, downloadFile, fileUrl } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, formatDateTime, formatFCFA, formatSize } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState, OrgLogo } from "@/components/ui/Feedback";
import { SearchInput, Select } from "@/components/ui/Field";
import { Drawer, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { Barre, Erreur, Page } from "@/components/shared";
import type { Actualite, Evenement, OphCarte, Opportunite, PieceJointe, Projet, Soumission } from "@/types";
import { FicheOphContenu } from "./FicheOphDrawer";
import { RapportsOph } from "./RapportsOph";
import { VueDetail } from "./VueDetail";

type ModuleS = "news" | "projects" | "opportunities" | "events";
type Onglet = "fiche" | ModuleS | "rapports";
const MODULES: { id: ModuleS; label: string }[] = [
    { id: "news", label: "Actualités" },
    { id: "projects", label: "Projets & Programmes" },
    { id: "opportunities", label: "Opportunités" },
    { id: "events", label: "Agenda" },
];

/** Espace OPH : tableau des organisations ; un clic ouvre le panneau de l'OPH (fiche, propositions, rapports). */
export default function OphPage() {
    const { user } = useAuth();
    // Onglets du panneau : propositions des modules que le rôle valide, puis rapports s'il peut les lire
    const onglets: { id: Exclude<Onglet, "fiche">; label: string }[] = [
        ...MODULES.filter((m) => peutValider(user, m.id)),
        ...(peutVoir(user, "rapports") ? [{ id: "rapports" as const, label: "Rapports" }] : []),
    ];
    const [q, setQ] = useState("");
    const dq = useDebounce(q);
    const [ouverte, setOuverte] = useState<number | null>(null);
    const { data: ophs, isLoading, error, refetch } = useDonnee<OphCarte[]>("/admin/oph", { q: dq });
    const oph = ophs?.find((o) => o.id === ouverte) ?? null;

    return (
        <Page
            titre="Espace OPH"
            description={onglets.length ? "Cliquez sur une organisation pour ouvrir sa fiche, traiter ses propositions et ses rapports." : "Cliquez sur une organisation pour ouvrir sa fiche."}
        >
            <Card padded={false}>
                <Barre>
                    <SearchInput value={q} onChange={setQ} placeholder="Rechercher par nom ou localisation…" className="sm:w-96" label="Rechercher une OPH" />
                    {ophs && <p className="text-sm text-muted sm:ml-auto" aria-live="polite">{ophs.length} organisation{ophs.length > 1 ? "s" : ""}</p>}
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<OphCarte>
                        caption="Organisations de personnes handicapées"
                        loading={isLoading}
                        rows={ophs ?? []}
                        onRowClick={(o) => setOuverte(o.id)}
                        empty={<EmptyState title={dq ? "Aucune OPH ne correspond à la recherche" : "Aucune OPH adhérente pour le moment"} description="Les OPH apparaissent ici après l'acceptation de leur demande d'adhésion." />}
                        columns={[
                            {
                                key: "oph",
                                header: "Organisation",
                                render: (o) => (
                                    <span className="flex items-center gap-3">
                                        <OrgLogo sigle={o.sigle ?? o.denomination ?? "OPH"} src={o.logoUrl ? fileUrl(o.logoUrl) : null} size="sm" />
                                        <span className="min-w-0">
                                            <span className="block font-medium">{o.denomination}</span>
                                            {o.sigle && <span className="block text-xs text-muted">{o.sigle}</span>}
                                        </span>
                                    </span>
                                ),
                            },
                            {
                                key: "lieu",
                                header: "Localisation",
                                hideOnMobile: true,
                                render: (o) => <span className="inline-flex items-center gap-1 text-sm"><MapPin className="size-3.5 shrink-0 text-muted" aria-hidden />{[o.ville, o.region?.libelle].filter(Boolean).join(", ") || "—"}</span>,
                            },
                            { key: "statut", header: "Statut", hideOnMobile: true, render: (o) => <StatusBadge options={STATUTS.adherent} value={o.statut} /> },
                            ...(onglets.length
                                ? [{
                                      key: "attente",
                                      header: "À traiter",
                                      render: (o: OphCarte) =>
                                          o.totalEnAttente > 0 ? (
                                              <span className="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-semibold text-accent-700 ring-1 ring-accent-100">{o.totalEnAttente} en attente</span>
                                          ) : (
                                              <span className="text-xs text-muted">—</span>
                                          ),
                                  }]
                                : []),
                        ]}
                    />
                )}
            </Card>
            {oph && <PanneauOph key={oph.id} oph={oph} onglets={onglets} onClose={() => setOuverte(null)} />}
        </Page>
    );
}

/** Panneau latéral d'une OPH : onglets Fiche, propositions par module et rapports, traités sur place. */
function PanneauOph({ oph, onglets, onClose }: { oph: OphCarte; onglets: { id: Exclude<Onglet, "fiche">; label: string }[]; onClose: () => void }) {
    const [onglet, setOnglet] = useState<Onglet>(onglets.find((o) => (oph.enAttente[o.id] ?? 0) > 0)?.id ?? "fiche");
    return (
        <Drawer
            open
            onClose={onClose}
            width="max-w-4xl"
            title={oph.denomination ?? "OPH"}
            subtitle={[oph.sigle, [oph.ville, oph.region?.libelle].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || undefined}
        >
            <div className="px-5 pt-2">
                <Tabs
                    tabs={[{ id: "fiche", label: "Fiche" }, ...onglets.map((o) => ({ id: o.id, label: o.label, count: oph.enAttente[o.id] || undefined }))]}
                    value={onglet}
                    onChange={(id) => setOnglet(id as Onglet)}
                />
            </div>
            {onglet === "fiche" && <FicheOphContenu id={oph.id} />}
            {onglet === "rapports" && <RapportsOph key={oph.id} adherentId={oph.id} />}
            {onglet !== "fiche" && onglet !== "rapports" && <PropositionsOph key={onglet} oph={oph} module={onglet} />}
        </Drawer>
    );
}

/** Propositions d'un module pour l'OPH : liste, puis détail avec validation ou refus sur place. */
function PropositionsOph({ oph, module }: { oph: OphCarte; module: ModuleS }) {
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [detail, setDetail] = useState<Soumission | null>(null);
    const { data, isLoading, error, refetch } = useListe<Soumission>(`/admin/oph/${oph.id}/submissions`, { module, statutValidation: statut, page, limit: 10 });

    if (detail) return <DetailSoumission module={module} item={detail} onClose={() => setDetail(null)} />;
    return (
        <>
            <Barre>
                <Select label="Statut" options={STATUTS.validation} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-48" />
            </Barre>
            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : (
                <DataTable<Soumission>
                    caption={`Propositions : ${MODULES.find((m) => m.id === module)?.label}`}
                    loading={isLoading}
                    rows={data?.items ?? []}
                    onRowClick={setDetail}
                    empty={<EmptyState title="Aucune proposition" description="Cette OPH n'a rien proposé dans ce module pour ce statut." />}
                    columns={[
                        { key: "titre", header: "Titre", render: (r) => <span className="font-medium">{r.titre}</span> },
                        { key: "par", header: "Proposé par", hideOnMobile: true, render: (r) => (r.soumisPar ? `${r.soumisPar.prenoms} ${r.soumisPar.nom}` : "—") },
                        { key: "date", header: "Reçu le", hideOnMobile: true, render: (r) => formatDate((r as Actualite).createdAt) },
                        { key: "statut", header: "Statut", render: (r) => <StatusBadge options={STATUTS.validation} value={r.statutValidation} /> },
                    ]}
                />
            )}
            <Pagination meta={data?.meta} onPage={setPage} />
        </>
    );
}

function DetailSoumission({ module, item, onClose }: { module: ModuleS; item: Soumission; onClose: () => void }) {
    const { user } = useAuth();
    const action = useAction(["/admin/oph", "/admin/news", "/admin/projects", "/admin/opportunities", "/admin/events", "/admin/submissions"]);
    const { confirm, dialog } = useConfirm();
    // Le détail complet (pièces jointes comprises) est relu depuis l'API
    const { data: complet } = useDonnee<Soumission>(`/admin/submissions/${module}/${item.id}`);
    const pieces = complet?.piecesJointes ?? [];
    const enAttente = item.statutValidation === "EN_ATTENTE";
    const autorise = peutValider(user, module);

    const valider = () =>
        confirm({
            title: "Valider la soumission",
            message: <>« {item.titre} » sera validée et publiée sur le site. L'auteur sera prévenu par e-mail.</>,
            confirmLabel: "Valider et publier",
            onConfirm: () => action.mutateAsync({ method: "post", path: `/admin/submissions/${module}/${item.id}/approve`, succes: "Soumission validée et publiée" }).then(onClose),
        });
    const refuser = () =>
        confirm({
            title: "Refuser la soumission",
            message: <>Le motif sera transmis à l'auteur de « {item.titre} ».</>,
            confirmLabel: "Refuser",
            danger: true,
            requireReason: { label: "Motif du refus", placeholder: "Ex. : informations incomplètes, photo manquante…" },
            onConfirm: (motif) => action.mutateAsync({ method: "post", path: `/admin/submissions/${module}/${item.id}/reject`, data: { motif }, succes: "Soumission refusée" }).then(onClose),
        });

    return (
        <>
            <VueDetail
                onRetour={onClose}
                titre={item.titre}
                statut={<StatusBadge options={STATUTS.validation} value={item.statutValidation} />}
                actions={
                    enAttente && autorise ? (
                        <>
                            <Button variant="outline-danger" icon={<XCircle className="size-4" />} onClick={refuser}>Refuser</Button>
                            <Button icon={<CheckCircle2 className="size-4" />} onClick={valider}>Valider</Button>
                        </>
                    ) : undefined
                }
            >
                <>
                    {enAttente && !autorise && <Alert kind="info">Votre rôle permet de consulter cette soumission, pas de la valider.</Alert>}
                    {item.statutValidation === "REFUSEE" && item.motifRefus && <Alert kind="error" title="Motif du refus">{item.motifRefus}</Alert>}
                    <dl className="divide-y divide-line">
                        <InfoRow label="Soumis par">{item.soumisPar ? `${item.soumisPar.prenoms} ${item.soumisPar.nom}` : "—"}</InfoRow>
                        <InfoRow label="Reçu le">{formatDateTime((item as Actualite).createdAt)}</InfoRow>
                        {module === "news" && <InfoRow label="Catégorie">{(item as Actualite).categorie?.libelle}</InfoRow>}
                        {module === "projects" && (
                            <>
                                <InfoRow label="Domaine">{(item as Projet).domaine?.titre}</InfoRow>
                                <InfoRow label="Zone">{[(item as Projet).zone, (item as Projet).region?.libelle].filter(Boolean).join(", ") || "—"}</InfoRow>
                                <InfoRow label="Période">{`${formatDate((item as Projet).dateDebut)} → ${formatDate((item as Projet).dateFin)}`}</InfoRow>
                                <InfoRow label="Budget">{formatFCFA((item as Projet).budget)}</InfoRow>
                            </>
                        )}
                        {module === "opportunities" && (
                            <>
                                <InfoRow label="Type">{(item as Opportunite).type?.libelle}</InfoRow>
                                <InfoRow label="Région">{(item as Opportunite).region?.libelle}</InfoRow>
                                <InfoRow label="Date limite">{formatDate((item as Opportunite).dateLimite)}</InfoRow>
                            </>
                        )}
                        {module === "events" && (
                            <>
                                <InfoRow label="Type">{(item as Evenement).type?.libelle}</InfoRow>
                                <InfoRow label="Date">{formatDateTime((item as Evenement).dateDebut)}</InfoRow>
                                <InfoRow label="Lieu">{(item as Evenement).lieu}</InfoRow>
                            </>
                        )}
                    </dl>
                    <Contenu module={module} item={item} />
                    {pieces.length > 0 && (
                        <Fichiers titre="Pièces jointes" fichiers={pieces} chemin={(f) => `/admin/submissions/${module}/${item.id}/files/${f.id}`} />
                    )}
                </>
            </VueDetail>
            {dialog}
        </>
    );
}

function Contenu({ module, item }: { module: ModuleS; item: Soumission }) {
    if (module === "news") {
        const a = item as Actualite;
        return (
            <div>
                {a.resume && <p className="mb-3 font-medium">{a.resume}</p>}
                {/* Le contenu reste affiché en texte : pas d'interprétation HTML d'une saisie externe. */}
                <p className="whitespace-pre-line text-sm">{a.contenu.replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n")}</p>
            </div>
        );
    }
    if (module === "projects") {
        const p = item as Projet;
        return (
            <div className="space-y-3 text-sm">
                {[["Présentation", p.presentation], ["Objectifs", p.objectifs], ["Activités", p.activites], ["Résultats", p.resultats]].map(([t, v]) => v ? <div key={t}><h3 className="font-semibold">{t}</h3><p className="whitespace-pre-line">{v}</p></div> : null)}
            </div>
        );
    }
    const texte =
        module === "opportunities" ? (item as Opportunite).description : (item as Evenement).description;
    return texte ? <p className="whitespace-pre-line text-sm">{texte}</p> : null;
}

/** Fichiers d'une soumission : téléchargement authentifié (fichiers privés). */
function Fichiers({ titre, fichiers, chemin }: { titre: string; fichiers: Pick<PieceJointe, "id" | "nomFichier" | "taille">[]; chemin: (f: Pick<PieceJointe, "id">) => string }) {
    const toast = useToast();
    return (
        <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Paperclip className="size-4" aria-hidden />{titre}</h3>
            <ul className="divide-y divide-line rounded-lg border border-line">
                {fichiers.map((f) => (
                    <li key={f.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <FileText className="size-4 shrink-0 text-brand-600" aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{f.nomFichier} <span className="text-xs text-muted">· {formatSize(f.taille)}</span></span>
                        <Button
                            variant="secondary"
                            size="sm"
                            icon={<Download className="size-4" />}
                            onClick={() => downloadFile(chemin(f), undefined, f.nomFichier).catch((e) => toast.error("Téléchargement impossible", apiError(e).message))}
                        >
                            Télécharger
                        </Button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
