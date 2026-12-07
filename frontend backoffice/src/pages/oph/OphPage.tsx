import { useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Download, FileText, IdCard, MapPin, Paperclip, XCircle } from "lucide-react";
import { peutValider, peutVoir, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useAction, useDonnee, useListe } from "@/hooks/useApi";
import { useToast } from "@/context/ToastContext";
import { apiError, downloadFile } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatFCFA, formatSize } from "@/lib/format";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, InfoRow } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Alert, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { SearchInput, Select } from "@/components/ui/Field";
import { Drawer, useConfirm } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Tabs } from "@/components/ui/Tabs";
import { Barre, Erreur, Page } from "@/components/shared";
import type { Actualite, Evenement, OphCarte, Opportunite, PieceJointe, Projet, Soumission } from "@/types";
import { FicheOphDrawer } from "./FicheOphDrawer";
import { RapportsOph } from "./RapportsOph";

type ModuleS = "news" | "projects" | "opportunities" | "events";
type Onglet = ModuleS | "rapports";
const MODULES: { id: ModuleS; label: string }[] = [
    { id: "news", label: "Actualités" },
    { id: "projects", label: "Projets & Programmes" },
    { id: "opportunities", label: "Opportunités" },
    { id: "events", label: "Agenda" },
];
const PAR_LIGNE = 5;

export default function OphPage() {
    const { user } = useAuth();
    // Onglets limités aux modules que le rôle valide, plus les rapports s'il peut les lire ; sans aucun, la carte ouvre la fiche de l'OPH
    const modules: { id: Onglet; label: string }[] = [
        ...MODULES.filter((m) => peutValider(user, m.id)),
        ...(peutVoir(user, "rapports") ? [{ id: "rapports" as const, label: "Rapports" }] : []),
    ];
    const [q, setQ] = useState("");
    const dq = useDebounce(q);
    const [deplie, setDeplie] = useState(false);
    const [selection, setSelection] = useState<number | null>(null);
    const [fiche, setFiche] = useState<number | null>(null);
    const { data: ophs, isLoading, error, refetch } = useDonnee<OphCarte[]>("/admin/oph", { q: dq });

    // Repliée : une ligne de 5 cartes. L'OPH sélectionnée reste toujours visible.
    const visibles = useMemo(() => {
        const liste = ophs ?? [];
        if (deplie || liste.length <= PAR_LIGNE) return liste;
        const debut = liste.slice(0, PAR_LIGNE);
        const choisie = liste.find((o) => o.id === selection);
        return choisie && !debut.includes(choisie) ? [...debut.slice(0, PAR_LIGNE - 1), choisie] : debut;
    }, [ophs, deplie, selection]);
    const choisie = ophs?.find((o) => o.id === selection) ?? null;

    return (
        <Page
            titre="Espace OPH"
            description={modules.length ? "Consultez les organisations de personnes handicapées et validez leurs soumissions." : "Consultez les fiches des organisations de personnes handicapées."}
        >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SearchInput value={q} onChange={setQ} placeholder="Rechercher par nom ou localisation…" className="sm:w-96" label="Rechercher une OPH" />
                {ophs && <p className="text-sm text-muted" aria-live="polite">{ophs.length} organisation{ophs.length > 1 ? "s" : ""}</p>}
            </div>

            {error ? (
                <Erreur erreur={error} onRetry={refetch} />
            ) : isLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-24" />)}</div>
            ) : !ophs?.length ? (
                <EmptyState title={dq ? "Aucune OPH ne correspond à la recherche" : "Aucune OPH adhérente pour le moment"} description="Les OPH apparaissent ici après l'acceptation de leur demande d'adhésion." />
            ) : (
                <>
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                        {visibles.map((o) => (
                            <li key={o.id}>
                                <button
                                    type="button"
                                    aria-pressed={modules.length ? o.id === selection : undefined}
                                    onClick={() => (modules.length ? setSelection(o.id === selection ? null : o.id) : setFiche(o.id))}
                                    className={cn(
                                        "card flex h-full w-full flex-col gap-1 p-3.5 text-left transition-colors hover:border-brand-300",
                                        o.id === selection && "border-brand-600 ring-2 ring-brand-100",
                                    )}
                                >
                                    <span className="line-clamp-2 text-sm font-semibold leading-snug">{o.denomination}</span>
                                    <span className="flex items-center gap-1 text-xs text-muted"><MapPin className="size-3 shrink-0" aria-hidden />{[o.ville, o.region?.libelle].filter(Boolean).join(", ") || "Localisation non renseignée"}</span>
                                    {o.totalEnAttente > 0 && (
                                        <span className="mt-1 self-start rounded-full bg-accent-50 px-2 py-0.5 text-xs font-semibold text-accent-700 ring-1 ring-accent-100">
                                            {o.totalEnAttente} en attente
                                        </span>
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                    {ophs.length > PAR_LIGNE && (
                        <div className="mt-3 flex justify-center">
                            <Button variant="secondary" size="sm" onClick={() => setDeplie((d) => !d)} icon={deplie ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />} aria-expanded={deplie}>
                                {deplie ? "Voir moins" : `Voir plus (${ophs.length - PAR_LIGNE})`}
                            </Button>
                        </div>
                    )}
                </>
            )}

            {modules.length > 0 && choisie ? (
                <Soumissions key={choisie.id} oph={choisie} modules={modules} onFiche={() => setFiche(choisie.id)} />
            ) : (
                ophs &&
                ophs.length > 0 && (
                    <p className="mt-8 text-center text-sm text-muted">
                        {modules.length ? "Sélectionnez une OPH pour afficher ses soumissions." : "Sélectionnez une OPH pour ouvrir sa fiche."}
                    </p>
                )
            )}
            <FicheOphDrawer id={fiche} onClose={() => setFiche(null)} />
        </Page>
    );
}

function Soumissions({ oph, modules, onFiche }: { oph: OphCarte; modules: { id: Onglet; label: string }[]; onFiche: () => void }) {
    const [onglet, setOnglet] = useState<Onglet>(modules[0].id);
    const module = onglet === "rapports" ? null : onglet;
    const [statut, setStatut] = useState("");
    const [page, setPage] = useState(1);
    const [detail, setDetail] = useState<Soumission | null>(null);
    const { data, isLoading, error, refetch } = useListe<Soumission>(`/admin/oph/${oph.id}/submissions`, { module, statutValidation: statut, page, limit: 10 }, !!module);

    return (
        <section className="mt-8" aria-labelledby="soumissions-titre">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 id="soumissions-titre" className="text-lg font-semibold">Soumissions de {oph.sigle ?? oph.denomination}</h2>
                <Button variant="secondary" size="sm" icon={<IdCard className="size-4" />} onClick={onFiche}>Voir la fiche de l'OPH</Button>
            </div>
            <Card padded={false}>
                <div className="px-4 pt-2">
                    <Tabs tabs={modules.map((m) => ({ id: m.id, label: m.label, count: oph.enAttente[m.id] || undefined }))} value={onglet} onChange={(m) => (setOnglet(m as Onglet), setStatut(""), setPage(1))} />
                </div>
                {module ? (
                <>
                <Barre>
                    <Select label="Statut" options={STATUTS.validation} placeholder="Tous" value={statut} onChange={(e) => (setStatut(e.target.value), setPage(1))} className="sm:w-48" />
                </Barre>
                {error ? (
                    <Erreur erreur={error} onRetry={refetch} />
                ) : (
                    <DataTable<Soumission>
                        caption={`Soumissions ${MODULES.find((m) => m.id === module)?.label}`}
                        loading={isLoading}
                        rows={data?.items ?? []}
                        onRowClick={setDetail}
                        empty={<EmptyState title="Aucune soumission" description="Cette OPH n'a rien soumis dans ce module pour ce statut." />}
                        columns={[
                            { key: "titre", header: "Titre", render: (r) => <span className="font-medium">{r.titre}</span> },
                            { key: "par", header: "Soumis par", hideOnMobile: true, render: (r) => (r.soumisPar ? `${r.soumisPar.prenoms} ${r.soumisPar.nom}` : "—") },
                            { key: "date", header: "Reçu le", hideOnMobile: true, render: (r) => formatDate((r as Actualite).createdAt) },
                            { key: "statut", header: "Statut", render: (r) => <StatusBadge options={STATUTS.validation} value={r.statutValidation} /> },
                        ]}
                    />
                )}
                <Pagination meta={data?.meta} onPage={setPage} />
                </>
                ) : (
                    <RapportsOph adherentId={oph.id} />
                )}
            </Card>
            {module && <DetailSoumission module={module} item={detail} onClose={() => setDetail(null)} />}
        </section>
    );
}

function DetailSoumission({ module, item, onClose }: { module: ModuleS; item: Soumission | null; onClose: () => void }) {
    const { user } = useAuth();
    const action = useAction(["/admin/oph", "/admin/news", "/admin/projects", "/admin/opportunities", "/admin/events", "/admin/submissions"]);
    const { confirm, dialog } = useConfirm();
    // Le détail complet (pièces jointes comprises) est relu depuis l'API
    const { data: complet } = useDonnee<Soumission>(item ? `/admin/submissions/${module}/${item.id}` : null);
    if (!item) return null;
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
            <Drawer
                open
                onClose={onClose}
                title={item.titre}
                subtitle={<StatusBadge options={STATUTS.validation} value={item.statutValidation} />}
                footer={
                    enAttente && autorise ? (
                        <>
                            <Button variant="outline-danger" icon={<XCircle className="size-4" />} onClick={refuser}>Refuser</Button>
                            <Button icon={<CheckCircle2 className="size-4" />} onClick={valider}>Valider</Button>
                        </>
                    ) : undefined
                }
            >
                <div className="space-y-4 p-5">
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
                </div>
            </Drawer>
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
