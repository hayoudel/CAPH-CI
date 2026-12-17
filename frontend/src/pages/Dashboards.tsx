import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { StatutValidation, TableauDeBord } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { formatDate, formatDay, formatXof, STATUTS_ADHERENT, STATUTS_COTISATION, STATUTS_RAPPORT } from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';

function Panel({ title, children, more }: { title: string; children: ReactNode; more?: { to: string; label: string } }) {
  const id = `p-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id} className="panel__title">{title}</h2>
      {children}
      {more && <p className="panel__more"><Link to={more.to}>{more.label}</Link></p>}
    </section>
  );
}

const MODULES = [
  { cle: 'news', libelle: 'Actualités', lien: '/espace/actualites', droit: 'redaction' },
  { cle: 'events', libelle: 'Événements', lien: '/espace/evenements', droit: 'redaction' },
  { cle: 'projects', libelle: 'Projets', lien: '/espace/projets', droit: 'propositions' },
  { cle: 'opportunities', libelle: 'Opportunités', lien: '/espace/opportunites', droit: 'propositions' },
  { cle: 'documents', libelle: 'Documents', lien: '/espace/documents', droit: 'propositions' },
] as const;

function Propositions({ d }: { d: TableauDeBord }) {
  const { can } = useAuth();
  const lignes = MODULES.filter((m) => can(m.droit)).map((m) => ({ ...m, n: d.propositions[m.cle] }));
  if (!lignes.length) return null;
  const nb = (c: Partial<Record<StatutValidation, number>>, s: StatutValidation) => c[s] ?? 0;
  return (
    <Panel title="Mes propositions à la CAPH-CI">
      <ul className="plain-list">
        {lignes.map((l) => (
          <li key={l.cle}>
            <Link to={l.lien} className="item__title">{l.libelle}</Link>
            <span className="item__meta">
              {nb(l.n, 'BROUILLON')} brouillon(s) · {nb(l.n, 'EN_ATTENTE')} en attente · {nb(l.n, 'VALIDEE')} publiée(s)
              {nb(l.n, 'REFUSEE') > 0 && <> · <strong>{nb(l.n, 'REFUSEE')} refusée(s) à corriger</strong></>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function MemberView({ d, prenoms }: { d: TableauDeBord; prenoms: string }) {
  const { can } = useAuth();
  const a = d.adherent;
  const nom = a.type === 'PERSONNE_MORALE' ? (a.denomination ?? a.sigle ?? '') : `${a.prenoms ?? ''} ${a.nom ?? ''}`.trim();
  const refusees = Object.values(d.propositions).reduce((t, c) => t + (c.REFUSEE ?? 0), 0);
  const aCompleter = d.rapports.A_COMPLETER ?? 0;
  const rapports = Object.entries(d.rapports).filter(([, n]) => (n ?? 0) > 0);
  return (
    <>
      <header className="page-head">
        <h1>Bonjour {prenoms}</h1>
        <p><strong className="org-name">{nom}</strong></p>
        <dl className="facts">
          <div><dt>N° d’adhérent</dt><dd>{a.numeroAdherent}</dd></div>
          <div><dt>Adhésion</dt><dd>{STATUTS_ADHERENT[a.statut] ?? a.statut}</dd></div>
        </dl>
      </header>

      <div className="stack">
        {a.statut !== 'ACTIF' && <Alert kind="error" title="Adhésion non active">Vous pouvez consulter votre espace, mais pas proposer de contenu ni transmettre de rapport. Contactez la CAPH-CI.</Alert>}
        {(refusees > 0 || aCompleter > 0) && (
          <Alert kind="error" title="La CAPH-CI attend une action de votre part">
            <ul className="plain-list">
              {refusees > 0 && <li>{refusees} proposition(s) refusée(s) : corrigez-les puis soumettez-les de nouveau.</li>}
              {aCompleter > 0 && <li><Link to="/espace/rapports?statut=A_COMPLETER">{aCompleter} rapport(s) à compléter</Link></li>}
            </ul>
          </Alert>
        )}
        <div className="dash-cols">
          <div className="dash-col">
          <Panel title="Communications non lues" more={{ to: '/espace/communications', label: 'Toutes les communications' }}>
            {d.communicationsNonLues === 0 ? <p className="empty">Vous avez tout lu.</p>
              : <p style={{ margin: 0 }}><Link to="/espace/communications?filtre=nonlues"><strong>{d.communicationsNonLues}</strong> {d.communicationsNonLues > 1 ? 'communications non lues' : 'communication non lue'}</Link></p>}
          </Panel>
          {can('rapports') && (
            <Panel title="Rapports transmis" more={{ to: '/espace/rapports', label: 'Voir mes rapports' }}>
              {rapports.length === 0 ? <p className="empty">Aucun rapport transmis pour le moment.</p> : (
                <ul className="plain-list">{rapports.map(([s, n]) => <li key={s}><span className="item__title">{STATUTS_RAPPORT[s] ?? s}</span><span className="item__meta">{n}</span></li>)}</ul>
              )}
            </Panel>
          )}
          {can('cotisations') && (
            <Panel title={`Cotisation ${new Date().getFullYear()}`} more={{ to: '/espace/cotisations', label: 'Historique des cotisations' }}>
              {d.cotisationAnneeEnCours
                ? <p style={{ margin: 0 }}>{formatXof(d.cotisationAnneeEnCours.montant)} — <strong>{STATUTS_COTISATION[d.cotisationAnneeEnCours.statut]}</strong></p>
                : <p className="empty">Aucune cotisation enregistrée pour cette année.</p>}
            </Panel>
          )}
          <Panel title="Prochaines opportunités" more={{ to: '/espace/opportunites', label: 'Toutes les opportunités' }}>
            {d.opportunitesOuvertes.length === 0 ? <p className="empty">Aucune opportunité ouverte pour le moment.</p> : (
              <ul className="plain-list">
                {d.opportunitesOuvertes.slice(0, 3).map((o) => (
                  <li key={o.id}>
                    <Link to={`/espace/opportunites/${o.id}`} className="item__title">{o.titre}</Link>
                    <span className="item__meta">{o.type.libelle} · {o.dateLimite ? `jusqu’au ${formatDate(o.dateLimite)}` : 'sans date limite'}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          </div>
          <div className="dash-col">
          <Propositions d={d} />
          <Panel title="Prochains événements" more={{ to: '/espace/evenements', label: 'Voir l’agenda' }}>
            {d.prochainsEvenements.length === 0 ? <p className="empty">Aucun événement à venir pour le moment.</p> : (
              <ul className="plain-list">
                {d.prochainsEvenements.slice(0, 3).map((e) => (
                  <li key={e.id}><span className="item__title">{e.titre}</span><span className="item__meta">{formatDay(e.dateDebut)} · {e.type.libelle}{e.lieu ? ` · ${e.lieu}` : ''}</span></li>
                ))}
              </ul>
            )}
          </Panel>
          </div>
        </div>
      </div>
    </>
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
