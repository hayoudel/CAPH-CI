import { lazy, Suspense, type ReactNode } from "react";
import { Link, Route, Routes } from "react-router-dom";
import { Lock } from "lucide-react";
import { peutVoir, type Module } from "@/constants";
import { useAuth } from "@/context/AuthContext";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/Button";
import { EmptyState, Spinner } from "@/components/ui/Feedback";
import ConnexionPage from "@/pages/auth/ConnexionPage";
import { MotDePasseOubliePage, ReinitialiserPage } from "@/pages/auth/MotDePassePages";

const TableauDeBordPage = lazy(() => import("@/pages/tableau/TableauDeBordPage"));
const OphPage = lazy(() => import("@/pages/oph/OphPage"));
const CaphPage = lazy(() => import("@/pages/caph/CaphPage"));
const ActualitesPage = lazy(() => import("@/pages/caph/ActualitesPage"));
const ProjetsPage = lazy(() => import("@/pages/caph/ProjetsPage"));
const OpportunitesPage = lazy(() => import("@/pages/caph/OpportunitesPage"));
const AgendaPage = lazy(() => import("@/pages/caph/AgendaPage"));
const DelegationsPage = lazy(() => import("@/pages/caph/DelegationsPage"));
const AnnuairePage = lazy(() => import("@/pages/caph/AnnuairePage"));
const PartenairesPage = lazy(() => import("@/pages/caph/PartenairesPage"));
const DocumentsPage = lazy(() => import("@/pages/caph/DocumentsPage"));
const MediathequePage = lazy(() => import("@/pages/caph/MediathequePage"));
const IndicateursPage = lazy(() => import("@/pages/caph/IndicateursPage"));
const DomainesPage = lazy(() => import("@/pages/caph/DomainesPage"));
const CabinetPage = lazy(() => import("@/pages/caph/cabinet/CabinetPage"));
const FormulairePage = lazy(() => import("@/pages/formulaire/FormulairePage"));
const CommunicationsPage = lazy(() => import("@/pages/espace-membres/CommunicationsPage"));
const UtilisateursPage = lazy(() => import("@/pages/admin/UtilisateursPage"));
const JournalPage = lazy(() => import("@/pages/admin/JournalPage"));
const ParametresPage = lazy(() => import("@/pages/admin/ParametresPage"));
const ProfilPage = lazy(() => import("@/pages/admin/ProfilPage"));

/** Affichage seulement : l'API refuse de toute façon les requêtes non autorisées. */
function Acces({ modules, children }: { modules: Module[]; children: ReactNode }) {
    const { user } = useAuth();
    if (!modules.some((m) => peutVoir(user, m)))
        return (
            <EmptyState
                icon={<Lock className="size-6" />}
                title="Accès non autorisé"
                description="Votre rôle ne permet pas d'ouvrir ce module. Contactez l'Administrateur général si vous pensez qu'il s'agit d'une erreur."
                action={<Link to="/"><Button variant="secondary">Retour au tableau de bord</Button></Link>}
            />
        );
    return <>{children}</>;
}

const page = (m: Module | Module[], el: ReactNode) => <Acces modules={Array.isArray(m) ? m : [m]}>{el}</Acces>;

export function AppRoutes() {
    return (
        <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
            <Routes>
                <Route path="/connexion" element={<ConnexionPage />} />
                <Route path="/mot-de-passe-oublie" element={<MotDePasseOubliePage />} />
                <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserPage />} />
                <Route element={<AdminLayout />}>
                    <Route index element={page("tableau", <TableauDeBordPage />)} />
                    <Route path="oph" element={page("oph", <OphPage />)} />
                    <Route path="caph-ci">
                        <Route index element={<CaphPage />} />
                        <Route path="actualites" element={page("actualites", <ActualitesPage />)} />
                        <Route path="projets" element={page("projets", <ProjetsPage />)} />
                        <Route path="opportunites" element={page("opportunites", <OpportunitesPage />)} />
                        <Route path="agenda" element={page("agenda", <AgendaPage />)} />
                        <Route path="delegations" element={page("delegations", <DelegationsPage />)} />
                        <Route path="annuaire" element={page("annuaire", <AnnuairePage />)} />
                        <Route path="partenaires" element={page("partenaires", <PartenairesPage />)} />
                        <Route path="documents" element={page("documents", <DocumentsPage />)} />
                        <Route path="mediatheque" element={page("mediatheque", <MediathequePage />)} />
                        <Route path="indicateurs" element={page("indicateurs", <IndicateursPage />)} />
                        <Route path="domaines" element={page("domaines", <DomainesPage />)} />
                        <Route path="cabinet" element={page("cabinet", <CabinetPage />)} />
                    </Route>
                    <Route path="formulaire" element={page(["adhesions", "partenariats", "inscriptions"], <FormulairePage />)} />
                    <Route path="communications" element={page("communications", <CommunicationsPage />)} />
                    <Route path="utilisateurs" element={page("utilisateurs", <UtilisateursPage />)} />
                    <Route path="journal" element={page("journal", <JournalPage />)} />
                    <Route path="parametres" element={page("parametres", <ParametresPage />)} />
                    <Route path="profil" element={<ProfilPage />} />
                    <Route path="*" element={<EmptyState title="Page introuvable" description="L'adresse demandée n'existe pas." action={<Link to="/"><Button>Retour au tableau de bord</Button></Link>} />} />
                </Route>
            </Routes>
        </Suspense>
    );
}
