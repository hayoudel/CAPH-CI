import { Navigate, Route, Routes } from 'react-router-dom';
import { RequireAuth } from './auth/RequireAuth';
import { AppShell } from './layouts/AppShell';
import { AuthLayout } from './layouts/AuthLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { DirectoryDetailPage, DirectoryPage } from './pages/DirectoryPage';
import { EvenementsPage } from './pages/content/EvenementsPage';
import { CommunicationDetailPage, CommunicationsPage } from './pages/content/CommunicationsPage';
import { CotisationsPage } from './pages/content/CotisationsPage';
import { DocumentsPage } from './pages/content/DocumentsPage';
import { NewsDetailPage, NewsListPage } from './pages/content/NewsPage';
import { ProjectDetailPage, ProjectsPage, ProjetPubliePage } from './pages/projects/ProjectsPage';
import { RapportDetailPage, RapportsPage } from './pages/content/RapportsPage';
import { OpportunitiesPage, OpportunityDetailPage } from './pages/content/OpportunitiesPage';
import { AccountPage } from './pages/org/AccountPage';
import { OrganizationPage } from './pages/org/OrganizationPage';
import { TeamPage } from './pages/org/TeamPage';
import { VisibilityPage } from './pages/org/VisibilityPage';
import { AdhesionInfoPage } from './pages/adhesion/AdhesionInfoPage';
import { TrackPage } from './pages/adhesion/TrackPage';
import { WizardPage } from './pages/adhesion/WizardPage';
import { NotFoundPage } from './pages/ComingSoonPage';
import { MemberDashboardPage } from './pages/Dashboards';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SetPasswordPage } from './pages/SetPasswordPage';

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="adhesion" element={<AdhesionInfoPage />} />
        <Route path="adhesion/demande" element={<WizardPage />} />
        <Route path="adhesion/suivi" element={<TrackPage />} />
        <Route path="adhesion/reprendre" element={<Navigate to="/adhesion/suivi" replace />} />
        <Route path="annuaire" element={<DirectoryPage />} />
        <Route path="annuaire/:id" element={<DirectoryDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="connexion" element={<LoginPage />} />
        <Route path="mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="reinitialiser-mot-de-passe" element={<SetPasswordPage />} />
        {/* Liens envoyés par l'API dans les e-mails (SITE_URL/espace-membres/...) */}
        <Route path="espace-membres/reinitialiser-mot-de-passe" element={<SetPasswordPage />} />
        <Route path="espace-membres/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route path="activer-compte" element={<SetPasswordPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="espace" element={<MemberDashboardPage />} />
          <Route path="espace/compte" element={<AccountPage />} />
          <Route path="espace/communications" element={<CommunicationsPage />} />
          <Route path="espace/communications/:id" element={<CommunicationDetailPage />} />
          <Route path="espace/documents" element={<DocumentsPage />} />
          <Route path="espace/opportunites" element={<OpportunitiesPage />} />
          <Route path="espace/opportunites/:id" element={<OpportunityDetailPage />} />
          <Route path="espace/evenements" element={<EvenementsPage />} />
          <Route element={<RequireAuth droit="oph" />}>
            <Route path="espace/organisation" element={<OrganizationPage />} />
            <Route path="espace/equipe" element={<TeamPage />} />
            <Route path="espace/annuaire" element={<VisibilityPage />} />
          </Route>
          <Route element={<RequireAuth droit="rapports" />}>
            <Route path="espace/rapports" element={<RapportsPage />} />
            <Route path="espace/rapports/:id" element={<RapportDetailPage />} />
          </Route>
          <Route element={<RequireAuth droit="propositions" />}>
            <Route path="espace/projets" element={<ProjectsPage />} />
            <Route path="espace/projets/publie/:slug" element={<ProjetPubliePage />} />
            <Route path="espace/projets/:id" element={<ProjectDetailPage />} />
          </Route>
          <Route element={<RequireAuth droit="redaction" />}>
            <Route path="espace/actualites" element={<NewsListPage />} />
            <Route path="espace/actualites/:id" element={<NewsDetailPage />} />
          </Route>
          <Route element={<RequireAuth droit="cotisations" />}>
            <Route path="espace/cotisations" element={<CotisationsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
