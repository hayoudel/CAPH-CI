import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { StatutValidation, TableauDeBord } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { CalendarDays, Check, FileText, Inbox, Plus, Sparkles, Wallet, type LucideIcon } from 'lucide-react';
import { formatDate, formatXof, STATUTS_ADHERENT, STATUTS_COTISATION, STATUTS_RAPPORT } from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { LienFleche } from '../ui/LienFleche';

const jourCourt = (v: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(v));

function Stat({ icon: Icon, titre, valeur, legende, lien }: { icon: LucideIcon; titre: string; valeur: ReactNode; legende: ReactNode; lien: { to: string; label: string } }) {
  const id = `stat-${titre.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section className="panel carte" aria-labelledby={id}>
      <h3 id={id} className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><Icon size={18} /></span>{titre}</h3>
      <p className="stat__valeur">{valeur}</p>
      <p className="stat__legende">{legende}</p>
      <div style={{ marginTop: 'auto' }}><LienFleche to={lien.to}>{lien.label}</LienFleche></div>
    </section>
  );
}

const MODULES = [
  { cle: 'news', libelle: 'Actualités', lien: '/espace/actualites', droit: 'redaction' },
  { cle: 'events', libelle: 'Événements', lien: '/espace/evenements?vue=propositions', droit: 'redaction' },
  { cle: 'projects', libelle: 'Projets', lien: '/espace/projets', droit: 'propositions' },
  { cle: 'opportunities', libelle: 'Opportunités', lien: '/espace/opportunites?vue=propositions', droit: 'propositions' },
  { cle: 'documents', libelle: 'Documents', lien: '/espace/documents?vue=propositions', droit: 'propositions' },
] as const;

function Propositions({ d }: { d: TableauDeBord }) {
  const { can } = useAuth();
  const lignes = MODULES.filter((m) => can(m.droit)).map((m) => ({ ...m, n: d.propositions[m.cle] }));
  if (!lignes.length) return null;
  const nb = (c: Partial<Record<StatutValidation, number>>, s: StatutValidation) => c[s] ?? 0;
  const refus = lignes.some((l) => nb(l.n, 'REFUSEE') > 0);
  return (
    <section className="panel panel--flush" aria-labelledby="dash-propositions">
      <div className="panel__intro">
        <h2 id="dash-propositions">Mes propositions à la CAPH-CI</h2>
        <p>Retrouvez les brouillons, les propositions en attente et les publications.</p>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th scope="col">Catégorie</th><th scope="col" className="num">Brouillons</th><th scope="col" className="num">En attente</th>
              {refus && <th scope="col" className="num">Refusées</th>}<th scope="col" className="num">Publiées</th></tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.cle}>
                <th scope="row" style={{ background: 'none' }}><Link to={l.lien} className="lien-fleche" style={{ minHeight: 0 }}>{l.libelle}</Link></th>
                <td className="num">{nb(l.n, 'BROUILLON')}</td>
                <td className="num">{nb(l.n, 'EN_ATTENTE')}</td>
                {refus && <td className="num">{nb(l.n, 'REFUSEE') > 0 ? <strong>{nb(l.n, 'REFUSEE')}</strong> : 0}</td>}
                <td className="num">{nb(l.n, 'VALIDEE')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MemberView({ d, prenoms }: { d: TableauDeBord; prenoms: string }) {
  const { can } = useAuth();
  const a = d.adherent;
  const nom = a.type === 'PERSONNE_MORALE' ? (a.denomination ?? a.sigle ?? '') : `${a.prenoms ?? ''} ${a.nom ?? ''}`.trim();
  const refusees = Object.values(d.propositions).reduce((t, c) => t + (c.REFUSEE ?? 0), 0);
  const aCompleter = d.rapports.A_COMPLETER ?? 0;
  const rapports = Object.entries(d.rapports).filter(([, n]) => (n ?? 0) > 0);
  const totalRapports = rapports.reduce((t, [, n]) => t + (n ?? 0), 0);
  const actif = a.statut === 'ACTIF';
  return (
    <div className="stack">
      <header className="panel accueil">
        <div>
          <p className="eyebrow">Tableau de bord</p>
          <h1>Bonjour {prenoms}</h1>
          <p className="accueil__org">{nom}</p>
          {actif && can('propositions') && (
            <Link to="/espace/projets" state={{ proposer: true }} className="btn btn--primary"><Plus aria-hidden="true" size={18} />Proposer un projet</Link>
          )}
        </div>
        <div className="carte-adhesion">
          <div className="carte-adhesion__haut">
            <span>Adhésion</span>
            <span className="badge">{actif && <Check aria-hidden="true" size={14} />}{STATUTS_ADHERENT[a.statut] ?? a.statut}</span>
          </div>
          <small>N° d’adhérent</small>
          <strong>{a.numeroAdherent}</strong>
        </div>
      </header>

      {!actif && <Alert kind="error" title="Adhésion non active">Vous pouvez consulter votre espace, mais pas proposer de contenu ni transmettre de rapport. Contactez la CAPH-CI.</Alert>}
      {(refusees > 0 || aCompleter > 0) && (
        <Alert kind="error" title="La CAPH-CI attend une action de votre part">
          <ul className="plain-list">
            {refusees > 0 && <li>{refusees} proposition(s) refusée(s) : corrigez-les puis soumettez-les de nouveau.</li>}
            {aCompleter > 0 && <li><Link to="/espace/rapports?statut=A_COMPLETER">{aCompleter} rapport(s) à compléter</Link></li>}
          </ul>
        </Alert>
      )}

      <div className="section-head"><h2>Votre activité en bref</h2></div>
      <div className="grid-3">
        <Stat icon={Inbox} titre="Communications non lues" valeur={d.communicationsNonLues}
          legende={d.communicationsNonLues === 0 ? 'Vous avez tout lu.' : <Link to="/espace/communications?filtre=nonlues">{d.communicationsNonLues > 1 ? 'Communications à lire' : 'Communication à lire'}</Link>}
          lien={{ to: '/espace/communications', label: 'Toutes les communications' }} />
        {can('rapports') && (
          <Stat icon={FileText} titre="Rapports transmis" valeur={totalRapports}
            legende={rapports.length === 0 ? 'Aucun rapport transmis pour le moment.' : rapports.map(([s, n]) => `${n} ${(STATUTS_RAPPORT[s] ?? s).toLowerCase()}`).join(' · ')}
            lien={{ to: '/espace/rapports', label: 'Voir mes rapports' }} />
        )}
        {can('cotisations') && (
          <Stat icon={Wallet} titre={`Cotisation ${new Date().getFullYear()}`}
            valeur={d.cotisationAnneeEnCours ? formatXof(d.cotisationAnneeEnCours.montant) : '—'}
            legende={d.cotisationAnneeEnCours ? STATUTS_COTISATION[d.cotisationAnneeEnCours.statut] : 'Aucune cotisation enregistrée pour cette année.'}
            lien={{ to: '/espace/cotisations', label: 'Historique des cotisations' }} />
        )}
      </div>

      <div className="section-head"><h2>À venir</h2></div>
      <div className="grid-deux">
        <section className="panel carte" aria-labelledby="dash-evenements">
          <h3 id="dash-evenements" className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><CalendarDays size={18} /></span>Prochains événements</h3>
          {d.prochainsEvenements.length === 0 ? <p className="empty">Aucun événement à venir pour le moment.</p> : (
            <ul className="liste-dates">
              {d.prochainsEvenements.slice(0, 3).map((e) => (
                <li key={e.id}>
                  <span className="date-chip">{jourCourt(e.dateDebut)}</span>
                  <div><strong>{e.titre}</strong><span>{e.type.libelle}{e.lieu ? ` · ${e.lieu}` : ''}</span></div>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 'auto' }}><LienFleche to="/espace/evenements">Voir l’agenda</LienFleche></div>
        </section>
        <section className="panel carte" aria-labelledby="dash-opportunites">
          <h3 id="dash-opportunites" className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><Sparkles size={18} /></span>Prochaines opportunités</h3>
          {d.opportunitesOuvertes.length === 0 ? <p className="empty">Aucune opportunité ouverte pour le moment.</p> : (
            <ul className="liste-dates">
              {d.opportunitesOuvertes.slice(0, 3).map((o) => (
                <li key={o.id}>
                  {o.dateLimite && <span className="date-chip">{jourCourt(o.dateLimite)}</span>}
                  <div>
                    <Link to={`/espace/opportunites/${o.id}`}>{o.titre}</Link>
                    <span>{o.type.libelle} · {o.dateLimite ? `jusqu’au ${formatDate(o.dateLimite)}` : 'sans date limite'}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div style={{ marginTop: 'auto' }}><LienFleche to="/espace/opportunites">Voir les opportunités</LienFleche></div>
        </section>
      </div>

      <Propositions d={d} />
    </div>
  );
}

export function MemberDashboardPage() {
  usePageTitle('Tableau de bord');
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<TableauDeBord>('/member/dashboard') });
  if (q.isPending) return <Spinner label="Chargement de votre tableau de bord…" />;
  if (q.isError) {
    return (
      <>
        <Alert kind="error" title="Chargement impossible">{q.error instanceof ApiError ? q.error.message : 'Le tableau de bord n’a pas pu être chargé.'}</Alert>
        <Button variant="secondary" onClick={() => q.refetch()}>Réessayer</Button>
      </>
    );
  }
  return <MemberView d={q.data} prenoms={user?.prenoms ?? ''} />;
}
