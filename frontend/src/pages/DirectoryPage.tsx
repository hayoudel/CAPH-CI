import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { OphPublique, Paginated } from '../api/types';
import { useOptions } from '../lib/useReferences';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button, LinkButton } from '../ui/Button';
import { SelectField, TextField } from '../ui/Field';
import { Spinner } from '../ui/Spinner';

const LIMIT = 12;

export function DirectoryPage() {
  usePageTitle('Annuaire des organisations');
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const regions = useOptions('REGION');
  const handicaps = useOptions('TYPE_HANDICAP');
  const page = Number(params.get('page') ?? 1) || 1;
  const query = { q: params.get('q') ?? undefined, regionId: params.get('regionId') ?? undefined, typeHandicapId: params.get('typeHandicapId') ?? undefined, page, limit: LIMIT };
  const list = useQuery({
    queryKey: ['directory', query],
    queryFn: () => api<Paginated<OphPublique>>('/public/oph', { auth: false, query }),
    placeholderData: (prev) => prev,
  });

  const setParam = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); setParam('q', text.trim()); };
  const reset = () => { setText(''); setParams({}); };
  const total = list.data?.meta.total ?? 0;
  const pages = list.data?.meta.totalPages ?? 1;
  const hasFilter = ['q', 'regionId', 'typeHandicapId'].some((k) => params.get(k));

  return (
    <div className="container stack">
      <div className="page-head">
        <h1>Annuaire des organisations</h1>
        <p>Les organisations de personnes handicapées membres de la CAPH-CI.</p>
      </div>

      <form className="panel" role="search" aria-label="Rechercher une organisation" onSubmit={submit}>
        <div className="filters">
          <TextField label="Nom, sigle ou ville" type="search" value={text} onChange={(e) => setText(e.target.value)} />
          <SelectField label="Région" value={params.get('regionId') ?? ''} placeholder="Toutes les régions" options={regions} onChange={(e) => setParam('regionId', e.target.value)} />
          <SelectField label="Type de handicap" value={params.get('typeHandicapId') ?? ''} placeholder="Tous les types" options={handicaps} onChange={(e) => setParam('typeHandicapId', e.target.value)} />
        </div>
        <div className="row row--end">
          {hasFilter && <Button variant="secondary" onClick={reset}>Effacer la recherche</Button>}
          <Button type="submit">Rechercher</Button>
        </div>
      </form>

      <div aria-live="polite">
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && <p><strong>{total}</strong> {total > 1 ? 'organisations trouvées' : 'organisation trouvée'}</p>}
      </div>

      {list.data && total === 0 && (
        <p className="empty">{hasFilter ? 'Aucune organisation ne correspond à votre recherche. Essayez avec moins de critères.' : 'Aucune organisation n’est encore publiée dans l’annuaire.'}</p>
      )}
      {list.data && total > 0 && (
        <ul className="card-grid">
          {list.data.items.map((o) => (
            <li key={o.id}>
              <Link className="card-link" to={`/annuaire/${o.id}`}>
                <article className="panel">
                  <h2 className="panel__title">{o.denomination}</h2>
                  {o.sigle && <p className="item__meta">{o.sigle}</p>}
                  <p style={{ margin: 0 }}>{[o.ville, o.region?.libelle].filter(Boolean).join(', ') || 'Lieu non précisé'}</p>
                  {o.typesHandicap.length > 0 && <p className="item__meta" style={{ marginTop: 'var(--space-2)' }}>{o.typesHandicap.map((d) => d.libelle).join(' · ')}</p>}
                </article>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}>Page précédente</Button>
          <span>Page {page} sur {pages}</span>
          <Button variant="secondary" disabled={page >= pages} onClick={() => setParam('page', String(page + 1))}>Page suivante</Button>
        </nav>
      )}
    </div>
  );
}

export function DirectoryDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['directory', id], queryFn: () => api<OphPublique>(`/public/oph/${id}`, { auth: false }), retry: false });
  usePageTitle(q.data?.denomination ?? 'Organisation');

  if (q.isLoading) return <div className="container"><Spinner /></div>;
  if (q.isError || !q.data) {
    return (
      <div className="container container--narrow stack">
        <h1>Organisation introuvable</h1>
        <p>Cette organisation n’existe pas ou n’apparaît pas dans l’annuaire.</p>
        <LinkButton to="/annuaire">Retour à l’annuaire</LinkButton>
      </div>
    );
  }
  const o = q.data;
  const hasContact = o.email || o.telephone || o.adresse;
  return (
    <div className="container container--narrow stack">
      <div className="page-head">
        {o.logoUrl && <img src={o.logoUrl} alt={`Logo de ${o.denomination ?? 'l’organisation'}`} style={{ maxHeight: 96 }} />}
        <h1>{o.denomination}</h1>
        {o.sigle && <p>{o.sigle}</p>}
      </div>
      {o.description && <section className="panel"><p className="prose" style={{ margin: 0 }}>{o.description}</p></section>}
      <section className="panel" aria-labelledby="loc">
        <h2 id="loc" className="panel__title">Où et comment</h2>
        <dl className="dl">
          <dt>Ville</dt><dd>{o.ville ?? 'Non précisée'}</dd>
          <dt>Région</dt><dd>{o.region?.libelle ?? 'Non précisée'}</dd>
          <dt>Délégations</dt><dd>{o.delegationsOph.map((d) => d.nom).join(', ') || 'Aucune'}</dd>
          <dt>Domaine et zone d’intervention</dt><dd>{o.domaineZoneIntervention ?? 'Non précisés'}</dd>
        </dl>
        <h3 style={{ marginTop: 'var(--space-4)' }}>Types de handicap concernés</h3>
        {o.typesHandicap.length ? <ul className="tags">{o.typesHandicap.map((d) => <li key={d.id} className="badge badge--grey">{d.libelle}</li>)}</ul> : <p className="empty">Non précisés.</p>}
      </section>
      <section className="panel" aria-labelledby="ctc">
        <h2 id="ctc" className="panel__title">Contact</h2>
        {hasContact ? (
          <dl className="dl">
            {o.email && <><dt>E-mail</dt><dd><a href={`mailto:${o.email}`}>{o.email}</a></dd></>}
            {o.telephone && <><dt>Téléphone</dt><dd><a href={`tel:${o.telephone.replace(/[^+\d]/g, '')}`}>{o.telephone}</a></dd></>}
            {o.adresse && <><dt>Adresse</dt><dd>{o.adresse}</dd></>}
          </dl>
        ) : <p className="empty">Cette organisation n’a pas publié de coordonnées.</p>}
      </section>
    </div>
  );
}
