import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { Communication, Paginated, TableauDeBord } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Bolt, Briefcase, CalendarDays, Check, FileText, FolderKanban, Mail, Newspaper, Plus, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { STATUTS_ADHERENT } from '../lib/format';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { LienFleche } from '../ui/LienFleche';

const MOIS = ['JAN', 'FÉV', 'MAR', 'AVR', 'MAI', 'JUIN', 'JUIL', 'AOÛT', 'SEPT', 'OCT', 'NOV', 'DÉC'];
const jours = (v: string) => Math.ceil((new Date(v).getTime() - Date.now()) / 86_400_000);
const dateCourte = (v: string) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(new Date(v));
const somme = (c?: Partial<Record<string, number>>) => Object.values(c ?? {}).reduce<number>((t, n) => t + (n ?? 0), 0);

function Indicateur({ icon: Icon, titre, valeur, legende, to, alerte }: { icon: LucideIcon; titre: string; valeur: ReactNode; legende: ReactNode; to: string; alerte?: boolean }) {
  return (
    <Link to={to} className={`kpi${alerte ? ' kpi--alerte' : ''}`}>
      <span className="kpi__icone" aria-hidden="true"><Icon size={20} /></span>
      <span className="kpi__corps">
        <span className="kpi__titre">{titre}</span>
        <strong className="kpi__valeur">{valeur}</strong>
        <span className="kpi__legende">{legende}</span>
      </span>
    </Link>
  );
}

function Bloc({ titre, icon: Icon, lien, children }: { titre: string; icon: LucideIcon; lien: { to: string; label: string }; children: ReactNode }) {
  return (
    <section className="panel carte bloc">
      <div className="bloc__tete"><h2 className="bloc__titre"><Icon size={16} aria-hidden="true" />{titre}</h2><Link to={lien.to}>{lien.label}</Link></div>
      {children}
    </section>
  );
}

function MemberView({ d }: { d: TableauDeBord }) {
  const { can } = useAuth();
  const a = d.adherent;
  const nom = a.type === 'PERSONNE_MORALE' ? (a.denomination ?? a.sigle ?? '') : `${a.prenoms ?? ''} ${a.nom ?? ''}`.trim();
  const sigle = (a.sigle ?? nom).slice(0, 2).toUpperCase();
  const actif = a.statut === 'ACTIF';
  const recentes = useQuery({ queryKey: ['communications', 'dashboard'], queryFn: () => api<Paginated<Communication>>('/member/communications', { query: { page: 1, limit: 3 } }) });

  const refusees = Object.values(d.propositions).reduce((t, c) => t + (c.REFUSEE ?? 0), 0);
  const aCompleter = d.rapports.A_COMPLETER ?? 0;
  const projets = d.propositions.projects;
  const nbValides = (projets.VALIDEE ?? 0) + (projets.EN_ATTENTE ?? 0) + (projets.REFUSEE ?? 0);
  const actusEnAttente = d.propositions.news.EN_ATTENTE ?? 0;

  const taches: { cle: string; icon: LucideIcon; texte: ReactNode; to: string; etiquette: string; ton: 'danger' | 'warning' }[] = [];
  if (aCompleter > 0 && can('rapports')) taches.push({ cle: 'rap', icon: FileText, texte: `${aCompleter} rapport${aCompleter > 1 ? 's' : ''} à compléter : la CAPH-CI attend des précisions`, to: '/espace/rapports?statut=A_COMPLETER', etiquette: 'À compléter', ton: 'warning' });
  if (refusees > 0) taches.push({ cle: 'ref', icon: FolderKanban, texte: `${refusees} proposition${refusees > 1 ? 's' : ''} refusée${refusees > 1 ? 's' : ''} : corrigez-la${refusees > 1 ? 's' : ''} puis soumettez de nouveau`, to: '/espace/projets', etiquette: 'Refusé', ton: 'danger' });
  if (d.communicationsNonLues > 0) taches.push({ cle: 'com', icon: Mail, texte: `${d.communicationsNonLues} communication${d.communicationsNonLues > 1 ? 's' : ''} non lue${d.communicationsNonLues > 1 ? 's' : ''}`, to: '/espace/communications?filtre=nonlues', etiquette: 'À lire', ton: 'warning' });

  return (
    <div className="stack tdb">
      <header className="panel identite">
        <span className="avatar" aria-hidden="true">{sigle}</span>
        <div className="identite__nom"><h1>{nom}</h1><p>N° d’adhérent {a.numeroAdherent}</p></div>
        <span className={`badge ${actif ? 'badge--green' : 'badge--danger'}`}>{actif && <Check aria-hidden="true" size={12} />}Adhésion {(STATUTS_ADHERENT[a.statut] ?? a.statut).toLowerCase()}</span>
      </header>

      {!actif && <Alert kind="error" title="Adhésion non active">Vous pouvez consulter votre espace, mais pas proposer de contenu ni transmettre de rapport. Contactez la CAPH-CI.</Alert>}

      <div className="kpis">
        <Indicateur icon={Mail} titre="Communications" valeur={d.communicationsNonLues} legende={d.communicationsNonLues === 0 ? 'Tout est lu' : d.communicationsNonLues > 1 ? 'non lues' : 'non lue'} to="/espace/communications" />
        {can('propositions') && <Indicateur icon={FolderKanban} titre="Projets" valeur={nbValides} legende={`${projets.VALIDEE ?? 0} validé${(projets.VALIDEE ?? 0) > 1 ? 's' : ''} · ${projets.EN_ATTENTE ?? 0} en attente · ${projets.REFUSEE ?? 0} refusé${(projets.REFUSEE ?? 0) > 1 ? 's' : ''}`} to="/espace/projets" />}
        {can('rapports') && <Indicateur icon={FileText} titre="Rapports" valeur={aCompleter} legende={aCompleter > 0 ? 'à compléter' : `${somme(d.rapports)} transmis`} to="/espace/rapports" alerte={aCompleter > 0} />}
        {can('redaction') && <Indicateur icon={Newspaper} titre="Mes actualités" valeur={actusEnAttente} legende="en attente de validation" to="/espace/actualites" />}
      </div>

      {taches.length > 0 && (
        <section className="panel priorites" aria-labelledby="dash-faire">
          <div className="bloc__tete"><h2 id="dash-faire" className="bloc__titre"><Bolt size={16} aria-hidden="true" />À faire en priorité</h2></div>
          <ul className="lignes">
            {taches.map((t) => (
              <li key={t.cle} className="lignes__item">
                <t.icon size={16} aria-hidden="true" className={`ton-${t.ton}`} />
                <Link to={t.to} className="lignes__texte">{t.texte}</Link>
                <span className={`badge ${t.ton === 'danger' ? 'badge--danger' : 'badge--orange'}`}>{t.etiquette}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid-deux grid-deux--bas">
        <Bloc titre="Prochains événements" icon={CalendarDays} lien={{ to: '/espace/evenements', label: 'Agenda' }}>
          {d.prochainsEvenements.length === 0 ? <p className="empty">Aucun événement à venir.</p> : (
            <ul className="lignes">
              {d.prochainsEvenements.slice(0, 3).map((e) => (
                <li key={e.id} className="lignes__item">
                  <span className="tuile-date"><small>{MOIS[new Date(e.dateDebut).getMonth()]}</small><strong>{new Date(e.dateDebut).getDate()}</strong></span>
                  <span className="lignes__texte"><strong>{e.titre}</strong><small>{e.type.libelle}{e.lieu ? ` · ${e.lieu}` : ''}</small></span>
                </li>
              ))}
            </ul>
          )}
        </Bloc>
        <Bloc titre="Mes projets" icon={FolderKanban} lien={{ to: '/espace/projets', label: 'Tous les projets' }}>
          {nbValides === 0 ? <p className="empty">Aucun projet soumis pour le moment.</p> : (
            <ul className="barres">
              {([['VALIDEE', 'Validés', 'ok'], ['EN_ATTENTE', 'En attente', 'attente'], ['REFUSEE', 'Refusés', 'refus']] as const).map(([k, l, t]) => {
                const n = projets[k] ?? 0;
                return (
                  <li key={k}>
                    <div className="barres__ligne"><span>{l}</span><strong>{n}</strong></div>
                    <div className="progress" role="img" aria-label={`${l} : ${n} sur ${nbValides}`}><span className={`progress__${t}`} style={{ width: `${nbValides ? Math.round((n / nbValides) * 100) : 0}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
          {can('propositions') && <div className="bloc__pied"><LienFleche to="/espace/projets"><Plus size={14} aria-hidden="true" />Proposer un projet</LienFleche></div>}
        </Bloc>
        <Bloc titre="Opportunités ouvertes" icon={Briefcase} lien={{ to: '/espace/opportunites', label: 'Voir tout' }}>
          {d.opportunitesOuvertes.length === 0 ? <p className="empty">Aucune opportunité ouverte.</p> : (
            <ul className="lignes">
              {d.opportunitesOuvertes.slice(0, 3).map((o) => (
                <li key={o.id} className="lignes__item">
                  <span className="lignes__texte"><Link to={`/espace/opportunites/${o.id}`}><strong>{o.titre}</strong></Link><small>{o.dateLimite ? `Date limite ${dateCourte(o.dateLimite)}` : 'Sans date limite'}</small></span>
                  {o.dateLimite && jours(o.dateLimite) >= 0 && <span className={`badge ${jours(o.dateLimite) <= 14 ? 'badge--orange' : 'badge--grey'}`}>J-{jours(o.dateLimite)}</span>}
                </li>
              ))}
            </ul>
          )}
        </Bloc>
        <Bloc titre="Dernières communications" icon={Mail} lien={{ to: '/espace/communications', label: 'Boîte de réception' }}>
          {!recentes.data ? <p className="empty">{recentes.isError ? 'Chargement impossible.' : 'Chargement…'}</p> : recentes.data.items.length === 0 ? <p className="empty">Aucune communication.</p> : (
            <ul className="lignes">
              {recentes.data.items.map((c) => (
                <li key={c.id} className="lignes__item">
                  <span className={`point${c.lue ? ' point--lu' : ''}`} aria-label={c.lue ? 'Lue' : 'Non lue'} />
                  <span className="lignes__texte"><Link to={`/espace/communications/${c.id}`}><strong>{c.titre}</strong></Link><small>{dateCourte(c.publieeLe)}</small></span>
                </li>
              ))}
            </ul>
          )}
        </Bloc>
      </div>
    </div>
  );
}

export function MemberDashboardPage() {
  usePageTitle('Tableau de bord');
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
  return <MemberView d={q.data} />;
}
