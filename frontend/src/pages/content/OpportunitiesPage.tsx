import { Briefcase, Check, Plus } from 'lucide-react';
import { LienFleche } from '../../ui/LienFleche';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { Opportunite, OpportuniteProposee, Paginated } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { formatDate, toDateInput } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Checkbox, SelectField, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { Pager } from '../../ui/Pager';
import { Spinner } from '../../ui/Spinner';
import { BoutonsProposition, MesPropositions, Vues } from './MesPropositions';
import { enregistrerProposition, flashEnregistrement, nettoyer, rafraichir, type Intent } from './propositions';

const ouverte = (o: { dateLimite: string | null }) => !o.dateLimite || new Date(o.dateLimite) >= new Date(new Date().toDateString());

function OpportuniteForm({ edit, onClose, onDone }: { edit?: OpportuniteProposee; onClose: () => void; onDone: (n: Notice) => void }) {
  const qc = useQueryClient();
  const types = useOptions('TYPE_OPPORTUNITE');
  const secteurs = useOptions('SECTEUR');
  const regions = useOptions('REGION');
  const [f, setF] = useState({
    titre: edit?.titre ?? '', typeId: edit ? String(edit.type.id) : '', secteurId: edit?.secteur ? String(edit.secteur.id) : '', regionId: edit?.region ? String(edit.region.id) : '',
    organisme: edit?.organisme ?? '', dateLimite: toDateInput(edit?.dateLimite), description: edit?.description ?? '', lienCandidature: edit?.lienCandidature ?? '', contactEmail: edit?.contactEmail ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<Intent | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  async function go(intent: Intent) {
    const next: Record<string, string> = {};
    if (f.titre.trim().length < 3) next.titre = 'Le titre doit contenir au moins 3 caractères.';
    if (!f.typeId) next.typeId = 'Choisissez le type.';
    if (!f.description.trim()) next.description = 'La description est obligatoire.';
    if (f.lienCandidature && !/^https?:\/\/\S+/.test(f.lienCandidature.trim())) next.lienCandidature = 'Lien invalide : commencez par https://';
    setErrors(next);
    if (Object.keys(next).length) { setNotice({ kind: 'error', title: 'Le formulaire contient des erreurs', text: 'Corrigez les champs signalés.' }); return; }
    setNotice(null); setBusy(intent);
    try {
      await enregistrerProposition('opportunities', {
        ...nettoyer({ titre: f.titre, organisme: f.organisme, description: f.description }),
        typeId: Number(f.typeId), secteurId: f.secteurId ? Number(f.secteurId) : null, regionId: f.regionId ? Number(f.regionId) : null,
        dateLimite: f.dateLimite || null, lienCandidature: f.lienCandidature.trim() || null, contactEmail: f.contactEmail.trim() || null,
      }, intent, edit?.id);
      rafraichir(qc, 'opportunities');
      onDone({ kind: 'success', ...flashEnregistrement(intent, edit?.statutValidation === 'VALIDEE') });
    } catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); setBusy(null); }
  }

  return (
    <Modal title={edit ? 'Modifier l’opportunité' : 'Proposer une opportunité'} onClose={onClose}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void go('submit'); }} noValidate>
        <p className="muted">Elle sera visible des membres après validation par la CAPH-CI.</p>
        <Flash notice={notice} />
        <TextField label="Titre" required value={f.titre} onChange={(e) => set('titre', e.target.value)} error={errors.titre} />
        <div className="form-grid">
          <SelectField label="Type" required value={f.typeId} placeholder="Choisir…" options={types} error={errors.typeId} onChange={(e) => set('typeId', e.target.value)} />
          <SelectField label="Secteur" value={f.secteurId} placeholder="Non précisé" options={secteurs} onChange={(e) => set('secteurId', e.target.value)} />
          <SelectField label="Région" value={f.regionId} placeholder="Non précisée" options={regions} onChange={(e) => set('regionId', e.target.value)} />
          <TextField label="Date limite" type="date" value={f.dateLimite} onChange={(e) => set('dateLimite', e.target.value)} hint="Facultatif." />
          <TextField label="Structure qui propose" value={f.organisme} onChange={(e) => set('organisme', e.target.value)} hint="Facultatif." />
          <TextField label="E-mail de contact" type="email" value={f.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} hint="Facultatif." />
        </div>
        <TextAreaField label="Description" required rows={6} value={f.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
        <TextField label="Lien pour candidater" type="url" value={f.lienCandidature} onChange={(e) => set('lienCandidature', e.target.value)} error={errors.lienCandidature} hint="Facultatif. Exemple : https://…" />
        <BoutonsProposition busy={busy} onDraft={() => void go('draft')} onCancel={onClose} />
      </form>
    </Modal>
  );
}

function Publiees({ onglets }: { onglets?: ReactNode }) {
  const f = useListParams();
  const types = useOptions('TYPE_OPPORTUNITE');
  const [text, setText] = useState(f.get('q'));
  const query = { q: f.get('q') || undefined, typeId: f.get('typeId') || undefined, reservees: f.get('reservees') || undefined, expirees: f.get('expirees') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['opportunities', query], queryFn: () => api<Paginated<Opportunite>>('/member/opportunities', { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  const hasFilter = f.has('q', 'typeId', 'reservees', 'expirees');
  return (
    <>
      <form className="panel" role="search" aria-label="Rechercher une opportunité" onSubmit={(e) => { e.preventDefault(); f.set('q', text.trim()); }}>
        {onglets && <div className="panel__onglets">{onglets}</div>}
        <p className="filtres__titre">Rechercher une opportunité</p>
        <div className="filters">
          <TextField label="Titre, description ou structure" type="search" value={text} onChange={(e) => setText(e.target.value)} />
          <SelectField label="Type" value={f.get('typeId')} placeholder="Tous les types" options={types} onChange={(e) => f.set('typeId', e.target.value)} />
        </div>
        <Checkbox label="Seulement les opportunités réservées aux membres" checked={f.get('reservees') === 'true'} onChange={(e) => f.set('reservees', e.target.checked ? 'true' : '')} />
        <Checkbox label="Inclure les opportunités dont la date limite est passée" checked={f.get('expirees') === 'true'} onChange={(e) => f.set('expirees', e.target.checked ? 'true' : '')} />
        <div className="row row--end">
          {hasFilter && <Button variant="secondary" onClick={() => { setText(''); f.reset(); }}>Effacer la recherche</Button>}
          <Button type="submit">Rechercher</Button>
        </div>
      </form>
      <div className="section-head" aria-live="polite">
        <h2>Opportunités publiées</h2>
        {list.data && <p>{total} {total > 1 ? 'opportunités trouvées' : 'opportunité trouvée'}</p>}
      </div>
      {list.isLoading && <Spinner />}
      {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
      {list.data && total === 0 && <p className="empty">Aucune opportunité ne correspond. Effacez la recherche ou incluez les opportunités passées.</p>}
      {list.data && total > 0 && (
        <ul className="stack-list">
          {list.data.items.map((o) => (
            <li key={o.id}>
              <article className="panel ligne" style={{ alignItems: 'flex-start' }}>
                <span className="icon-tile" aria-hidden="true"><Briefcase size={20} /></span>
                <div className="ligne__corps">
                  <h3 className="carte__titre"><Link to={`/espace/opportunites/${o.id}`}>{o.titre}</Link></h3>
                  <p className="carte__meta">
                    {o.type.libelle} · {o.dateLimite ? `Date limite : ${formatDate(o.dateLimite)}` : 'Sans date limite'}
                    {o.adherent ? ` · Proposée par ${o.adherent.sigle ?? o.adherent.denomination}` : ''}
                  </p>
                  <p className="carte__meta" style={{ marginTop: 'var(--space-1)' }}>{o.description.length > 280 ? `${o.description.slice(0, 280)}…` : o.description}</p>
                </div>
                <div className="ligne__fin">
                  {o.reserveeMembres && <span className="badge badge--orange">Réservée aux membres</span>}
                  <span className={ouverte(o) ? 'badge badge--green' : 'badge badge--grey'}>{ouverte(o) && <Check aria-hidden="true" size={14} />}{ouverte(o) ? 'Ouverte' : 'Terminée'}</span>
                  <LienFleche to={`/espace/opportunites/${o.id}`} label={`Voir l’opportunité « ${o.titre} »`}>Voir le détail</LienFleche>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(p) => f.set('page', String(p))} />
    </>
  );
}

export function OpportunitiesPage() {
  usePageTitle('Opportunités');
  const { can } = useAuth();
  const proposer = can('propositions');
  const f = useListParams();
  const vue = proposer && f.get('vue') === 'propositions' ? 'propositions' : 'publies';
  const [form, setForm] = useState<{ edit?: OpportuniteProposee } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const onglets = proposer ? <Vues vue={vue} publies="Opportunités publiées" onChange={(v) => f.set('vue', v === 'publies' ? '' : v)} /> : undefined;
  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Opportunités</h1>
          <p>Appels à projets, formations, emplois et autres offres, dont certaines sont réservées aux membres.</p>
        </div>
        {proposer && <div className="page-head__actions"><Button onClick={() => { setNotice(null); setForm({}); }}><Plus aria-hidden="true" size={18} />Proposer une opportunité</Button></div>}
      </header>
      {form && <OpportuniteForm edit={form.edit} onClose={() => setForm(null)} onDone={(n) => { setForm(null); setNotice(n); f.set('vue', 'propositions'); }} />}
      <div className="stack">
        {vue === 'publies' ? <Publiees onglets={onglets} /> : (
          <MesPropositions<OpportuniteProposee> type="opportunities" onglets={onglets} icon={Briefcase} what="Opportunité" notice={notice} setNotice={setNotice} onEdit={(p) => setForm({ edit: p })}
            details={(p) => <p className="item__meta" style={{ margin: 0 }}>{p.type.libelle}{p.dateLimite ? ` · date limite : ${formatDate(p.dateLimite)}` : ''}</p>} />
        )}
      </div>
    </>
  );
}

export function OpportunityDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['opportunity', id], queryFn: () => api<Opportunite>(`/member/opportunities/${id}`), retry: false });
  usePageTitle(q.data?.titre ?? 'Opportunité');
  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Opportunité introuvable</h1>
        <p>Cette opportunité n’existe pas ou n’est plus disponible.</p>
        <p><Link to="/espace/opportunites">Retour aux opportunités</Link></p>
      </div>
    );
  }
  const o = q.data;
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{o.titre}</h1>
        <p>
          <span className="badge badge--grey">{o.type.libelle}</span>{' '}
          <span className={ouverte(o) ? 'badge badge--green' : 'badge badge--grey'}>{ouverte(o) ? 'Ouverte' : 'Terminée'}</span>
          {o.reserveeMembres && <> <span className="badge badge--orange">Réservée aux membres</span></>}
        </p>
      </header>
      {!ouverte(o) && <Alert kind="info" title="Cette opportunité n’accepte plus de candidatures">La date limite était le {formatDate(o.dateLimite)}.</Alert>}
      <section className="panel" aria-labelledby="infos">
        <h2 id="infos" className="panel__title">En bref</h2>
        <dl className="dl">
          <dt>Date limite</dt><dd>{o.dateLimite ? formatDate(o.dateLimite) : 'Aucune date limite'}</dd>
          {o.organisme && <><dt>Proposée par</dt><dd>{o.organisme}</dd></>}
          {o.secteur && <><dt>Secteur</dt><dd>{o.secteur.libelle}</dd></>}
          {o.region && <><dt>Région</dt><dd>{o.region.libelle}</dd></>}
          {o.contactEmail && <><dt>Contact</dt><dd><a href={`mailto:${o.contactEmail}`}>{o.contactEmail}</a></dd></>}
        </dl>
      </section>
      <section className="panel" aria-labelledby="detail">
        <h2 id="detail" className="panel__title">Détails</h2>
        <p className="prose">{o.description}</p>
        {o.lienCandidature && <p><a className="btn btn--primary" href={o.lienCandidature} target="_blank" rel="noopener noreferrer">Candidater (nouvel onglet)</a></p>}
      </section>
      <p><Link to="/espace/opportunites">Retour aux opportunités</Link></p>
    </div>
  );
}
