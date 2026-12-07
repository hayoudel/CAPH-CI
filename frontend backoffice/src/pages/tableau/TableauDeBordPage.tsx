import { Link, useNavigate } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Building2, CalendarClock, ClipboardList, FolderKanban, Handshake, MapPinned, Megaphone, UserPlus, Users2 } from "lucide-react";
import { peutVoir, STATUTS } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { useDonnee } from "@/hooks/useApi";
import { formatDate, formatDateTime, relativeTime } from "@/lib/format";
import { Card, CardHeader, StatCard } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Erreur, Page } from "@/components/shared";

type Synthese = {
    reseau: { oph: number; adherentsPhysiques: number; delegations: number };
    // null : hors du périmètre du rôle
    aTraiter: { soumissions: Record<"actualites" | "projets" | "opportunites" | "evenements", number | null>; totalSoumissions: number; adhesions: number | null; partenariats: number | null; inscriptions: number | null };
    contenus: { actualitesPubliees: number | null; projetsEnCours: number | null; opportunitesOuvertes: number | null };
    adhesionsParStatut: Record<string, number> | null;
    prochainsEvenements: { id: number; titre: string; dateDebut: string; lieu: string | null; type: { libelle: string } }[];
    echeancesOpportunites: { id: number; titre: string; dateLimite: string }[];
    activite: { id: number; horodatage: string; utilisateurNom: string; module: string; action: string }[];
};

export default function TableauDeBordPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const { data, isLoading, error, refetch } = useDonnee<Synthese>("/admin/dashboard");
    if (error) return <Erreur erreur={error} onRetry={refetch} />;

    const voit = (m: Parameters<typeof peutVoir>[1]) => peutVoir(user, m);
    const valideOph = !!user?.validations.length;
    const soumissions = data
        ? [
              { module: "Actualités", total: data.aTraiter.soumissions.actualites },
              { module: "Projets", total: data.aTraiter.soumissions.projets },
              { module: "Opportunités", total: data.aTraiter.soumissions.opportunites },
              { module: "Agenda", total: data.aTraiter.soumissions.evenements },
          ].filter((x): x is { module: string; total: number } => x.total !== null)
        : [];
    const adhesions = data?.adhesionsParStatut ? STATUTS.adhesion.map((s) => ({ statut: s.label, total: data.adhesionsParStatut?.[s.value] ?? 0 })) : [];
    const aTraiter = valideOph || voit("adhesions") || voit("partenariats") || voit("inscriptions");
    const echeances = voit("agenda") || voit("opportunites");
    const lien = (m: Parameters<typeof peutVoir>[1], chemin: string) => (voit(m) ? () => navigate(chemin) : undefined);

    return (
        <Page titre={`Bonjour ${user?.prenoms ?? ""}`} description="Vue d'ensemble de votre périmètre et des éléments à traiter.">
            {aTraiter && (
                <section aria-labelledby="t-traiter" className="mb-8">
                    <h2 id="t-traiter" className="mb-3 text-[15px] font-semibold">À traiter</h2>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        {valideOph && <StatCard label="Soumissions OPH en attente" value={data?.aTraiter.totalSoumissions} icon={Users2} tone="accent" loading={isLoading} onClick={() => navigate("/oph")} />}
                        {voit("adhesions") && <StatCard label="Demandes d'adhésion en cours" value={data?.aTraiter.adhesions ?? undefined} icon={UserPlus} tone="brand" loading={isLoading} onClick={() => navigate("/formulaire?onglet=adhesion")} />}
                        {voit("partenariats") && <StatCard label="Nouvelles demandes de partenariat" value={data?.aTraiter.partenariats ?? undefined} icon={Handshake} tone="violet" loading={isLoading} onClick={() => navigate("/formulaire?onglet=partenariat")} />}
                        {voit("inscriptions") && <StatCard label="Nouvelles inscriptions" value={data?.aTraiter.inscriptions ?? undefined} icon={ClipboardList} tone="sky" loading={isLoading} onClick={() => navigate("/formulaire?onglet=inscription")} />}
                    </div>
                </section>
            )}

            <section aria-labelledby="t-reseau">
                <h2 id="t-reseau" className="mb-3 text-[15px] font-semibold">Réseau et contenus</h2>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="OPH adhérentes actives" value={data?.reseau.oph} icon={Building2} loading={isLoading} onClick={lien("annuaire", "/caph-ci/annuaire") ?? lien("oph", "/oph")} />
                    <StatCard label="Délégations actives" value={data?.reseau.delegations} icon={MapPinned} tone="green" loading={isLoading} onClick={lien("delegations", "/caph-ci/delegations")} />
                    {voit("actualites") && <StatCard label="Actualités publiées" value={data?.contenus.actualitesPubliees ?? undefined} icon={Megaphone} tone="sky" loading={isLoading} onClick={lien("actualites", "/caph-ci/actualites")} />}
                    {voit("projets") && <StatCard label="Projets en cours" value={data?.contenus.projetsEnCours ?? undefined} icon={FolderKanban} tone="brand" loading={isLoading} onClick={lien("projets", "/caph-ci/projets")} />}
                    {voit("opportunites") && <StatCard label="Opportunités ouvertes" value={data?.contenus.opportunitesOuvertes ?? undefined} icon={CalendarClock} tone="violet" loading={isLoading} onClick={lien("opportunites", "/caph-ci/opportunites")} />}
                </div>
            </section>

            <div className="mt-8 grid gap-6 xl:grid-cols-2">
                {valideOph && (
                    <Card>
                        <CardHeader title="Soumissions OPH en attente, par module" />
                        <Graphique donnees={soumissions} x="module" libelle="Soumissions" />
                    </Card>
                )}
                {voit("adhesions") && (
                    <Card>
                        <CardHeader title="Demandes d'adhésion par étape" />
                        <Graphique donnees={adhesions} x="statut" libelle="Demandes" />
                    </Card>
                )}
                {echeances && (
                    <Card>
                        <CardHeader title="Prochaines échéances" />
                        {!data?.prochainsEvenements.length && !data?.echeancesOpportunites.length ? (
                            <EmptyState title="Aucune échéance à venir" />
                        ) : (
                            <ul className="divide-y divide-line">
                                {data.prochainsEvenements.map((e) => (
                                    <li key={`e${e.id}`} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                                        <span><span className="font-medium">{e.titre}</span><span className="block text-xs text-muted">{e.type.libelle}{e.lieu ? ` · ${e.lieu}` : ""}</span></span>
                                        <span className="shrink-0 text-xs font-semibold text-brand-700">{formatDateTime(e.dateDebut)}</span>
                                    </li>
                                ))}
                                {data.echeancesOpportunites.map((o) => (
                                    <li key={`o${o.id}`} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                                        <span><span className="font-medium">{o.titre}</span><span className="block text-xs text-muted">Date limite d'une opportunité</span></span>
                                        <span className="shrink-0 text-xs font-semibold text-accent-700">{formatDate(o.dateLimite)}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                )}
                <Card>
                    <CardHeader
                        title={voit("journal") ? "Activité récente" : "Mon activité récente"}
                        action={voit("journal") ? <Link to="/journal" className="text-sm font-semibold text-brand-600 hover:underline">Tout le journal</Link> : undefined}
                    />
                    {!data?.activite.length ? (
                        <EmptyState title="Aucune activité enregistrée" />
                    ) : (
                        <ul className="divide-y divide-line">
                            {data.activite.map((a) => (
                                <li key={a.id} className="py-2.5 text-sm">
                                    <p>{a.action}</p>
                                    <p className="text-xs text-muted">{a.utilisateurNom} · {a.module} · <time dateTime={a.horodatage}>{relativeTime(a.horodatage)}</time></p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>
        </Page>
    );
}

function Graphique({ donnees, x, libelle }: { donnees: Record<string, string | number>[]; x: string; libelle: string }) {
    const total = donnees.reduce((s, d) => s + Number(d.total), 0);
    return (
        <>
            <div className="h-60" aria-hidden>
                <ResponsiveContainer>
                    {/* Barres horizontales : les libellés restent lisibles, même sur mobile */}
                    <BarChart data={donnees} layout="vertical" margin={{ left: 8, right: 16 }}>
                        <CartesianGrid horizontal={false} stroke="#e3e7ee" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                        <YAxis type="category" dataKey={x} tick={{ fontSize: 12 }} width={140} interval={0} />
                        <Tooltip formatter={(v) => [v, libelle]} cursor={{ fill: "#eef3fc" }} />
                        <Bar dataKey="total" fill="#163370" radius={[0, 4, 4, 0]} barSize={18} />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            {/* Équivalent textuel du graphique (lecteurs d'écran) */}
            <table className="sr-only">
                <caption>{libelle} : {total} au total</caption>
                <tbody>{donnees.map((d) => <tr key={String(d[x])}><th>{d[x]}</th><td>{d.total}</td></tr>)}</tbody>
            </table>
        </>
    );
}

