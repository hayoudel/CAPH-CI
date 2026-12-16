import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import type { Paginated, Projet, ProjetPublie } from '../../api/types';
import { enExamen, formatDate, formatXof, modifiable, republiable, STATUTS_PROJET, toDateInput } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { useDomaines, useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { Attachments } from '../../ui/Attachments';
import { Button } from '../../ui/Button';
import { ConfirmDelete, ItemActions } from '../../ui/ConfirmDelete';
import { CoverEditor } from '../../ui/CoverEditor';
import { SelectField, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { NewFilesPicker, noFiles, uploadNewFiles, type NewFiles } from '../../ui/NewFiles';
import { Pager } from '../../ui/Pager';
import { OPTIONS_VALIDATION, ValidationAlert, ValidationBadge } from '../../ui/Review';
import { Spinner } from '../../ui/Spinner';
import { cheminProposition, enregistrerProposition, FLASHES, flashEnregistrement, nettoyer, rafraichir, type Intent } from '../content/propositions';

export interface ProjectValues {
  titre: string; resume: string; presentation: string; objectifs: string; activites: string; resultats: string; beneficiaires: string;
  zone: string; dateDebut: string; dateFin: string; budget: string; statut: string; domaineId: string; regionId: string; publicCibleId: string;
}
export const emptyProject: ProjectValues = {
  titre: '', resume: '', presentation: '', objectifs: '', activites: '', resultats: '', beneficiaires: '', zone: '', dateDebut: '', dateFin: '',
  budget: '', statut: 'EN_PREPARATION', domaineId: '', regionId: '', publicCibleId: '',
};
const toValues = (p: Projet): ProjectValues => ({
  titre: p.titre, resume: p.resume ?? '', presentation: p.presentation ?? '', objectifs: p.objectifs ?? '', activites: p.activites ?? '',
  resultats: p.resultats ?? '', beneficiaires: p.beneficiaires ?? '', zone: p.zone ?? '', dateDebut: toDateInput(p.dateDebut), dateFin: toDateInput(p.dateFin),
  budget: p.budget != null ? String(p.budget) : '', statut: p.statut, domaineId: p.domaine ? String(p.domaine.id) : '',
  regionId: p.region ? String(p.region.id) : '', publicCibleId: p.publicCible ? String(p.publicCible.id) : '',
});

export function validateProject(v: ProjectValues): Record<string, string> {
  const e: Record<string, string> = {};
  const t = v.titre.trim().length;
  if (t < 3) e.titre = 'Le nom du projet doit contenir au moins 3 caractères.';
  else if (t > 200) e.titre = 'Le nom du projet ne peut pas dépasser 200 caractères.';
  if (v.resume.trim().length > 500) e.resume = 'Le résumé ne peut pas dépasser 500 caractères.';
  if (v.beneficiaires.trim().length > 300) e.beneficiaires = 'Les bénéficiaires ne peuvent pas dépasser 300 caractères.';
  if (v.zone.trim().length > 200) e.zone = 'La zone ne peut pas dépasser 200 caractères.';
  if (v.dateDebut && v.dateFin && v.dateFin < v.dateDebut) e.dateFin = 'La date de fin doit être postérieure à la date de début.';
  if (v.budget.trim() && !/^\d{1,13}$/.test(v.budget.trim())) e.budget = 'Le budget doit être un nombre entier de francs CFA, sans espace ni lettre.';
  return e;
}

const payload = (v: ProjectValues) => ({
  ...nettoyer({ titre: v.titre, resume: v.resume, presentation: v.presentation, objectifs: v.objectifs, activites: v.activites, resultats: v.resultats, beneficiaires: v.beneficiaires, zone: v.zone, statut: v.statut }),
  dateDebut: v.dateDebut || null, dateFin: v.dateFin || null, budget: v.budget.trim() ? Number(v.budget.trim()) : null,
  domaineId: v.domaineId ? Number(v.domaineId) : null, regionId: v.regionId ? Number(v.regionId) : null, publicCibleId: v.publicCibleId ? Number(v.publicCibleId) : null,
});

function ProjectForm({ initial, creating, busy, onSave, onCancel }: {
  initial: ProjectValues; creating: boolean; busy: Intent | null; onSave: (v: ProjectValues, i: Intent, f: NewFiles) => void; onCancel: () => void;
}) {
  const domaines = useDomaines();
  const regions = useOptions('REGION');
  const publics = useOptions('PUBLIC_CIBLE');
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<NewFiles>(noFiles);
  const set = <K extends keyof ProjectValues>(k: K, val: string) => setV((p) => ({ ...p, [k]: val }));
  function go(intent: Intent) {
    const e = validateProject(v);
    setErrors(e);
    if (Object.keys(e).length) { setTimeout(() => document.getElementById('form-errors')?.focus(), 0); return; }
    onSave(v, intent, files);
  }
  const area = (k: keyof ProjectValues, label: string, rows = 4, hint?: string) =>
    <TextAreaField label={label} rows={rows} value={v[k]} error={errors[k]} hint={hint} onChange={(e) => set(k, e.target.value)} />;
  return (
    <form onSubmit={(ev: FormEvent) => { ev.preventDefault(); go('submit'); }} noValidate className="stack">
      {Object.keys(errors).length > 0 && (
        <div id="form-errors" tabIndex={-1}><Alert kind="error" title="Le formulaire contient des erreurs"><ul>{Object.values(errors).map((m) => <li key={m}>{m}</li>)}</ul></Alert></div>
      )}
      <TextField label="Nom du projet" required value={v.titre} error={errors.titre} onChange={(e) => set('titre', e.target.value)} />
      {area('resume', 'Résumé', 3, 'Affiché dans la liste des projets. 500 caractères au maximum.')}
      {area('presentation', 'Présentation et contexte', 5)}
      {area('objectifs', 'Objectifs')}
      {area('activites', 'Activités prévues')}
      {area('resultats', 'Résultats attendus')}
      <TextField label="Bénéficiaires ciblés" value={v.beneficiaires} error={errors.beneficiaires} onChange={(e) => set('beneficiaires', e.target.value)} />
      <div className="grid-2">
        <SelectField label="Domaine d’intervention" value={v.domaineId} placeholder="Non précisé" options={domaines} onChange={(e) => set('domaineId', e.target.value)} />
        <SelectField label="Public cible" value={v.publicCibleId} placeholder="Non précisé" options={publics} onChange={(e) => set('publicCibleId', e.target.value)} />
        <SelectField label="Région" value={v.regionId} placeholder="Non précisée" options={regions} onChange={(e) => set('regionId', e.target.value)} />
        <TextField label="Zone d’intervention" value={v.zone} error={errors.zone} onChange={(e) => set('zone', e.target.value)} hint="Ville, commune…" />
        <TextField label="Date de début" type="date" value={v.dateDebut} onChange={(e) => set('dateDebut', e.target.value)} />
        <TextField label="Date de fin prévisionnelle" type="date" value={v.dateFin} error={errors.dateFin} onChange={(e) => set('dateFin', e.target.value)} />
        <TextField label="Budget estimatif (F CFA)" inputMode="numeric" value={v.budget} error={errors.budget} onChange={(e) => set('budget', e.target.value)} hint="Facultatif. Un nombre entier, par exemple 3500000." />
        <SelectField label="État d’avancement" value={v.statut} options={Object.entries(STATUTS_PROJET).map(([value, label]) => ({ value, label }))} onChange={(e) => set('statut', e.target.value)} />
      </div>
      {creating && <NewFilesPicker files={files} onChange={setFiles} label="Documents complémentaires (facultatif)" />}
      <div className="form-actions">
        <Button variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={() => go('draft')}>Enregistrer comme brouillon</Button>
        <Button type="submit" loading={busy === 'submit'} disabled={busy === 'draft'}>Soumettre à la validation</Button>
        <Button variant="ghost" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}

function Period({ debut, fin }: { debut: string | null; fin: string | null }) {
  if (!debut) return <>Dates à préciser</>;
  return <>{formatDate(debut)}{fin ? ` → ${formatDate(fin)}` : ''}</>;
}

/** Projets publiés sur le site (toutes organisations). */
function ProjetsPublies() {
  const f = useListParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const statut = f.get('etat') || undefined;
  const query = { q: f.get('q') || undefined, statut, page: f.page, limit: 12 };
  const list = useQuery({ queryKey: ['projects', 'publies', query], queryFn: () => api<Paginated<ProjetPublie>>('/public/projects', { auth: false, query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <div className="panel"><div className="filters">
        <SelectField label="État" value={f.get('etat')} placeholder="Tous" options={Object.entries(STATUTS_PROJET).map(([value, label]) => ({ value, label }))} onChange={(e) => f.set('etat', e.target.value)} />
      </div></div>
      <div aria-live="polite">
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && <p><strong>{total}</strong> {total > 1 ? 'projets publiés' : 'projet publié'}</p>}
      </div>
      {list.data && total === 0 && <p className="empty">Aucun projet publié pour le moment.</p>}
      {list.data && total > 0 && (
        <ul className="card-grid">
          {list.data.items.map((p) => (
            <li key={p.id}>
              <article className="panel project-card">
                <h2 className="panel__title"><Link to={`/espace/projets/publie/${p.slug}`}>{p.titre}</Link></h2>
                {p.resume && <p className="project-card__body">{p.resume}</p>}
                <p className="project-card__meta">{p.zone ? `${p.zone} · ` : ''}<Period debut={p.dateDebut} fin={p.dateFin} /></p>
                <div className="project-card__foot"><span className="badge badge--green">{STATUTS_PROJET[p.statut] ?? p.statut}</span></div>
                {user?.adherentId && p.adherent?.id === user.adherentId && (
                  <div className="item-actions">
                    <Button variant="secondary" className="btn--sm" aria-label={`Modifier la publication « ${p.titre} »`} onClick={() => navigate(`/espace/projets/${p.id}`, { state: { edit: true } })}>Modifier la publication</Button>
                    <p className="item__meta" style={{ margin: 'var(--space-1) 0 0' }}>Votre publication : elle sera retirée du site jusqu’à la nouvelle validation de la CAPH-CI.</p>
                  </div>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(p) => f.set('page', String(p))} />
    </>
  );
}

function MesProjets() {
  const f = useListParams('p_');
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Projet | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const query = { statutValidation: f.get('statut') || undefined, page: f.page, limit: 12 };
  const list = useQuery({ queryKey: ['projects', 'miens', query], queryFn: () => api<Paginated<Projet>>(cheminProposition('projects'), { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <Flash notice={notice} />
      {deleting && <ConfirmDelete what="Projet" title={deleting.titre} path={cheminProposition('projects', deleting.id)} invalidate={['projects']} onClose={() => setDeleting(null)} onDone={(n) => { setDeleting(null); setNotice(n); }} />}
      {(!list.data || total > 0 || f.get('statut')) && (
        <div className="panel"><div className="filters">
          <SelectField label="État" value={f.get('statut')} placeholder="Tous les états" options={OPTIONS_VALIDATION} onChange={(e) => f.set('statut', e.target.value)} />
        </div></div>
      )}
      <div aria-live="polite">
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && <p><strong>{total}</strong> {total > 1 ? 'projets proposés' : 'projet proposé'}</p>}
      </div>
      {list.data && total === 0 && <p className="empty">Votre organisation n’a pas encore proposé de projet.</p>}
      {list.data && total > 0 && (
        <ul className="card-grid">
          {list.data.items.map((p) => (
            <li key={p.id}>
              <article className="panel project-card">
                <h2 className="panel__title"><Link to={`/espace/projets/${p.id}`}>{p.titre}</Link></h2>
                {p.resume && <p className="project-card__body">{p.resume}</p>}
                <p className="project-card__meta">{p.zone ? `${p.zone} · ` : ''}<Period debut={p.dateDebut} fin={p.dateFin} /></p>
                <div className="project-card__foot">
                  <ValidationBadge statut={p.statutValidation} />
                  <Link to={`/espace/projets/${p.id}`} className="btn btn--secondary btn--sm">Voir le détail</Link>
                </div>
                <ItemActions title={p.titre} onEdit={() => navigate(`/espace/projets/${p.id}`, { state: { edit: true } })} onDelete={() => { setNotice(null); setDeleting(p); }} />
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(p) => f.set('page', String(p))} />
    </>
  );
}

export function ProjectsPage() {
  usePageTitle('Projets');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<Intent | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function create(v: ProjectValues, intent: Intent, files: NewFiles) {
    setNotice(null); setBusy(intent);
    let created: Projet;
    try { created = await api<Projet>(cheminProposition('projects'), { method: 'POST', body: payload(v) }); }
    catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); setBusy(null); return; }
    const failed = await uploadNewFiles(cheminProposition('projects', created.id), files);
    let flash: keyof typeof FLASHES = 'draft';
    if (intent === 'submit') { try { await api(`${cheminProposition('projects', created.id)}/submit`, { method: 'POST' }); flash = 'submit'; } catch { /* reste en brouillon */ } }
    rafraichir(qc, 'projects');
    setBusy(null); setAdding(false);
    navigate(`/espace/projets/${created.id}`, { state: { flash, failed } });
  }

  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Projets</h1>
          <p>Proposez les projets de votre organisation : ils sont publiés après validation par la CAPH-CI.</p>
        </div>
        <div className="page-head__actions"><Button onClick={() => { setNotice(null); setAdding(true); }}>+ Proposer un projet</Button></div>
      </header>
      {adding && (
        <Modal title="Proposer un projet" size="lg" onClose={() => setAdding(false)}>
          <p className="muted">Enregistrez un brouillon pour continuer plus tard, ou soumettez-le à la validation de la CAPH-CI.</p>
          <Flash notice={notice} />
          <ProjectForm initial={emptyProject} creating busy={busy} onSave={(v, i, fl) => void create(v, i, fl)} onCancel={() => setAdding(false)} />
        </Modal>
      )}
      <div className="stack">
        <section aria-labelledby="mes-props">
          <h2 id="mes-props">Mes propositions</h2>
          <MesProjets />
        </section>
        <section aria-labelledby="publies">
          <h2 id="publies">Projets publiés</h2>
          <ProjetsPublies />
        </section>
      </div>
    </>
  );
}

/** Détail d'un projet publié (lecture seule) : GET /public/projects/:slug. */
export function ProjetPubliePage() {
  const { slug } = useParams();
  const q = useQuery({
    queryKey: ['projects', 'publie', slug],
    queryFn: () => api<ProjetPublie & { presentation: string | null; objectifs: string | null; activites: string | null; resultats: string | null; budget: number | null }>(`/public/projects/${slug}`, { auth: false }),
    retry: false,
  });
  usePageTitle(q.data?.titre ?? 'Projet');
  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Projet introuvable</h1>
        <p>Ce projet n’existe pas ou n’est plus publié.</p>
        <p><Link to="/espace/projets">Retour aux projets</Link></p>
      </div>
    );
  }
  const p = q.data;
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{p.titre}</h1>
        <p><span className="badge badge--green">{STATUTS_PROJET[p.statut] ?? p.statut}</span>{p.adherent ? <> Projet de <strong className="org-name">{p.adherent.sigle ?? p.adherent.denomination}</strong></> : ''}</p>
      </header>
      <section className="panel" aria-labelledby="info">
        <h2 id="info" className="panel__title">Présentation</h2>
        <dl className="facts">
          <div><dt>Zone d’intervention</dt><dd>{p.zone ?? 'À préciser'}{p.region ? ` (${p.region.libelle})` : ''}</dd></div>
          <div><dt>Période</dt><dd><Period debut={p.dateDebut} fin={p.dateFin} /></dd></div>
          {p.budget != null && <div><dt>Budget estimatif</dt><dd>{formatXof(p.budget)}</dd></div>}
          {p.domaine && <div><dt>Domaine</dt><dd>{p.domaine.titre}</dd></div>}
        </dl>
        {p.resume && <p><strong>{p.resume}</strong></p>}
        <Block title="Présentation et contexte" text={p.presentation} />
        <Block title="Objectifs" text={p.objectifs} />
        <Block title="Activités prévues" text={p.activites} />
        <Block title="Résultats attendus" text={p.resultats} />
      </section>
      <p><Link to="/espace/projets">Retour aux projets</Link></p>
    </div>
  );
}

function Block({ title, text }: { title: string; text: string | null }) {
  return text ? <><h3>{title}</h3><p className="prose">{text}</p></> : null;
}

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const st = useLocation().state as { flash?: keyof typeof FLASHES; failed?: string[]; edit?: boolean } | null;
  const [editing, setEditing] = useState(!!st?.edit);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState<Intent | null>(null);
  const [notice, setNotice] = useState<Notice | null>(st?.flash ? { kind: 'success', ...FLASHES[st.flash] } : null);
  const key = ['projects', 'item', id];
  const q = useQuery({ queryKey: key, queryFn: () => api<Projet>(cheminProposition('projects', Number(id))), retry: false });
  usePageTitle(q.data?.titre ?? 'Projet');

  async function save(v: ProjectValues, intent: Intent) {
    setNotice(null); setBusy(intent);
    try {
      const p = await enregistrerProposition<Projet>('projects', payload(v), intent, Number(id));
      qc.setQueryData(key, p); rafraichir(qc, 'projects'); setEditing(false);
      setNotice({ kind: 'success', ...flashEnregistrement(intent, q.data?.statutValidation === 'VALIDEE') });
    } catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); } finally { setBusy(null); }
  }
  async function submitNow() {
    setNotice(null); setBusy('submit');
    try { qc.setQueryData(key, await api<Projet>(`${cheminProposition('projects', Number(id))}/submit`, { method: 'POST' })); rafraichir(qc, 'projects'); setNotice({ kind: 'success', ...FLASHES.submit }); }
    catch (e) { setNotice(errorNotice(e, 'Soumission impossible')); } finally { setBusy(null); }
  }

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Projet introuvable</h1>
        <p>{q.error instanceof ApiError && q.error.status === 404 ? 'Ce projet n’existe pas ou n’appartient pas à votre organisation.' : 'Le projet n’a pas pu être chargé.'}</p>
        <p><Link to="/espace/projets">Retour aux projets</Link></p>
      </div>
    );
  }
  const p = q.data;
  const mayEdit = modifiable(p.statutValidation);
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{p.titre}</h1>
        <p><ValidationBadge statut={p.statutValidation} /> <span className="badge badge--grey">{STATUTS_PROJET[p.statut]}</span></p>
        <p className="item__meta">Créé le {formatDate(p.createdAt)}{p.soumisPar ? ` par ${p.soumisPar.prenoms} ${p.soumisPar.nom}` : ''}</p>
      </header>
      <Flash notice={notice} />
      {st?.failed && st.failed.length > 0 && <Alert kind="error" title="Certains fichiers n’ont pas pu être envoyés">{st.failed.join(', ')}. Ajoutez-les de nouveau depuis cette page.</Alert>}
      <ValidationAlert statut={p.statutValidation} motif={p.motifRefus} what="ce projet" />
      {deleting && <ConfirmDelete what="Projet" title={p.titre} path={cheminProposition('projects', p.id)} invalidate={['projects']} onClose={() => setDeleting(false)} onDone={() => navigate('/espace/projets', { replace: true })} />}

      {editing ? (
        <section className="panel" aria-labelledby="edit">
          <h2 id="edit" className="panel__title">Modifier le projet</h2>
          <ProjectForm initial={toValues(p)} creating={false} busy={busy} onSave={(v, i) => void save(v, i)} onCancel={() => setEditing(false)} />
        </section>
      ) : (
        <section className="panel" aria-labelledby="info">
          <h2 id="info" className="panel__title">Présentation</h2>
          <dl className="facts">
            <div><dt>Zone d’intervention</dt><dd>{p.zone ?? 'À préciser'}{p.region ? ` (${p.region.libelle})` : ''}</dd></div>
            <div><dt>Période</dt><dd><Period debut={p.dateDebut} fin={p.dateFin} /></dd></div>
            {p.budget != null && <div><dt>Budget estimatif</dt><dd>{formatXof(p.budget)}</dd></div>}
            {p.domaine && <div><dt>Domaine</dt><dd>{p.domaine.titre}</dd></div>}
            {p.publicCible && <div><dt>Public cible</dt><dd>{p.publicCible.libelle}</dd></div>}
          </dl>
          {p.resume && <p><strong>{p.resume}</strong></p>}
          <Block title="Présentation et contexte" text={p.presentation} />
          <Block title="Objectifs" text={p.objectifs} />
          <Block title="Activités prévues" text={p.activites} />
          <Block title="Résultats attendus" text={p.resultats} />
          <Block title="Bénéficiaires ciblés" text={p.beneficiaires} />
          {mayEdit && (
            <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
              <Button loading={busy === 'submit'} onClick={() => void submitNow()}>{p.statutValidation === 'REFUSEE' ? 'Soumettre de nouveau' : 'Soumettre à la validation'}</Button>
              <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>Modifier le projet</Button>
              <Button variant="ghost" onClick={() => setDeleting(true)}>Supprimer</Button>
            </div>
          )}
          {(republiable(p.statutValidation) || enExamen(p.statutValidation)) && (
            <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
              <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>{enExamen(p.statutValidation) ? 'Modifier la proposition' : 'Modifier la publication'}</Button>
            </div>
          )}
        </section>
      )}
      <CoverEditor url={p.imageUrl} alt={p.titre} editable={mayEdit || republiable(p.statutValidation) || enExamen(p.statutValidation)}
        onChange={async (imageUrl) => { qc.setQueryData(key, await api<Projet>(cheminProposition('projects', p.id), { method: 'PATCH', body: { imageUrl } })); }} />
      <Attachments basePath={cheminProposition('projects', p.id)} queryKey={key} items={p.piecesJointes} editable={mayEdit || republiable(p.statutValidation) || enExamen(p.statutValidation)} />
      <p><Link to="/espace/projets">Retour aux projets</Link></p>
    </div>
  );
}
