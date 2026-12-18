import { Mail, MailOpen } from 'lucide-react';
import { LienFleche } from '../../ui/LienFleche';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { Communication, Paginated } from '../../api/types';
import { formatDateTime } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { DownloadButton } from '../../ui/DownloadButton';
import { SelectField } from '../../ui/Field';
import { Pager } from '../../ui/Pager';
import { Spinner } from '../../ui/Spinner';

const destinataires = (c: Communication) =>
  c.cible === 'ADHERENT' ? 'Adressée à votre organisation' : c.cible === 'DELEGATION' ? `Délégation ${c.delegation?.nom ?? ''}`.trim() : 'Tous les membres';
const extrait = (t: string) => (t.length > 220 ? `${t.slice(0, 220)}…` : t);

export function CommunicationsPage() {
  usePageTitle('Communications');
  const f = useListParams();
  const nonLues = f.get('filtre') === 'nonlues';
  const query = { nonLues: nonLues || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['communications', query], queryFn: () => api<Paginated<Communication>>('/member/communications', { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <header className="page-head">
        <h1>Communications</h1>
        <p>Les messages que la CAPH-CI adresse aux organisations membres.</p>
      </header>
      <div className="stack">
        <div className="panel"><p className="filtres__titre">Filtres</p><div className="filters">
          <SelectField label="Afficher" value={nonLues ? 'nonlues' : ''} options={[{ value: '', label: 'Toutes les communications' }, { value: 'nonlues', label: 'Seulement les non lues' }]}
            onChange={(e) => f.set('filtre', e.target.value)} />
        </div></div>
        <div className="section-head" aria-live="polite">
          <h2>{nonLues ? 'Communications non lues' : 'Toutes les communications'}</h2>
          {list.data && <p>{total} {total > 1 ? 'communications' : 'communication'}</p>}
        </div>
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && total === 0 && <p className="empty">{nonLues ? 'Vous avez tout lu.' : 'Aucune communication pour le moment.'}</p>}
        {list.data && total > 0 && (
          <ul className="stack-list">
            {list.data.items.map((c) => (
              <li key={c.id}>
                <article className={`panel ligne${c.lue ? '' : ' ligne--nonlue'}`} style={{ alignItems: 'flex-start' }}>
                  <span className="icon-tile" aria-hidden="true">{c.lue ? <MailOpen size={20} /> : <Mail size={20} />}</span>
                  <div className="ligne__corps">
                    <h3 className="carte__titre"><Link to={`/espace/communications/${c.id}`}>{c.titre}</Link></h3>
                    <p className="carte__meta">{formatDateTime(c.publieeLe)} — {destinataires(c)}</p>
                    <p className="carte__meta" style={{ marginTop: 'var(--space-1)' }}>{extrait(c.contenu)}</p>
                  </div>
                  <div className="ligne__fin">
                    {!c.lue && <span className="badge badge--orange">Non lue</span>}
                    <LienFleche to={`/espace/communications/${c.id}`} label={`Lire « ${c.titre} »`}>Lire</LienFleche>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
        <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(p) => f.set('page', String(p))} />
      </div>
    </>
  );
}

export function CommunicationDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['communication', id], queryFn: () => api<Communication>(`/member/communications/${id}`), retry: false });
  usePageTitle(q.data?.titre ?? 'Communication');
  // Ouvrir une communication la marque comme lue : on rafraîchit la liste et les compteurs.
  useEffect(() => {
    if (q.data) { void qc.invalidateQueries({ queryKey: ['communications'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); }
  }, [q.data, qc]);

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Communication introuvable</h1>
        <p>Ce message n’existe pas ou ne vous est pas destiné.</p>
        <p><Link to="/espace/communications">Retour aux communications</Link></p>
      </div>
    );
  }
  const c = q.data;
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{c.titre}</h1>
        <p>{formatDateTime(c.publieeLe)} — {destinataires(c)}{c.auteur ? ` — ${c.auteur.prenoms} ${c.auteur.nom}` : ''}</p>
      </header>
      <article className="panel">
        <p className="prose">{c.contenu}</p>
        {c.pieceJointe && (c.pieceJointe.protegee
          ? <DownloadButton path={`/member/communications/${c.id}/attachment`} name={`piece-jointe-${c.id}`} label="Télécharger la pièce jointe" />
          : <p><a href={c.pieceJointe.url} target="_blank" rel="noopener noreferrer">Ouvrir la pièce jointe (nouvel onglet)</a></p>)}
      </article>
      <p><Link to="/espace/communications">Retour aux communications</Link></p>
    </div>
  );
}
