import { LienFleche } from '../../ui/LienFleche';
import { Newspaper, Plus } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import type { Actualite, Paginated } from '../../api/types';
import { formatDate, modifiable, republiable } from '../../lib/format';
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
import { cheminProposition, enregistrerProposition, FLASHES, flashEnregistrement, nettoyer, rafraichir, type Intent } from './propositions';

export const RESUME_MAX = 400;

export interface NewsValues { titre: string; categorieId: string; domaineId: string; resume: string; contenu: string; texteAlternatif: string }
export const emptyNews: NewsValues = { titre: '', categorieId: '', domaineId: '', resume: '', contenu: '', texteAlternatif: '' };
const toValues = (a: Actualite): NewsValues => ({
  titre: a.titre, categorieId: String(a.categorie.id), domaineId: a.domaine ? String(a.domaine.id) : '', resume: a.resume ?? '', contenu: a.contenu, texteAlternatif: a.texteAlternatif ?? '',
});

/** Mêmes règles que l'API : on prévient avant l'envoi, le serveur reste l'arbitre final. */
export function validateNews(v: NewsValues): Record<string, string> {
  const e: Record<string, string> = {};
  const t = v.titre.trim().length;
  if (t < 3) e.titre = 'Le titre doit contenir au moins 3 caractères.';
  else if (t > 200) e.titre = 'Le titre ne peut pas dépasser 200 caractères.';
  if (!v.categorieId) e.categorieId = 'Choisissez une catégorie.';
  if (v.resume.trim().length > RESUME_MAX) e.resume = `Le résumé ne peut pas dépasser ${RESUME_MAX} caractères.`;
  if (!v.contenu.trim()) e.contenu = 'Le contenu est obligatoire.';
  return e;
}

const payload = (v: NewsValues) => ({
  ...nettoyer({ titre: v.titre, resume: v.resume, contenu: v.contenu, texteAlternatif: v.texteAlternatif }),
  categorieId: Number(v.categorieId), domaineId: v.domaineId ? Number(v.domaineId) : null,
});

function NewsForm({ initial, creating, busy, onSave, onCancel }: {
  initial: NewsValues; creating: boolean; busy: Intent | null; onSave: (v: NewsValues, intent: Intent, files: NewFiles) => void; onCancel: () => void;
}) {
  const categories = useOptions('CATEGORIE_ACTUALITE');
  const domaines = useDomaines();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<NewFiles>(noFiles);
  const set = <K extends keyof NewsValues>(k: K, val: NewsValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const len = v.resume.trim().length;
  function go(intent: Intent) {
    const e = validateNews(v);
    setErrors(e);
    if (Object.keys(e).length) { setTimeout(() => document.getElementById('form-errors')?.focus(), 0); return; }
    onSave(v, intent, files);
  }
  return (
    <form onSubmit={(ev: FormEvent) => { ev.preventDefault(); go('submit'); }} noValidate className="stack">
      {Object.keys(errors).length > 0 && (
        <div id="form-errors" tabIndex={-1}><Alert kind="error" title="Le formulaire contient des erreurs"><ul>{Object.values(errors).map((m) => <li key={m}>{m}</li>)}</ul></Alert></div>
      )}
      <TextField label="Titre de l’actualité" required value={v.titre} error={errors.titre} onChange={(e) => set('titre', e.target.value)} />
      <div className="grid-2">
        <SelectField label="Catégorie" required value={v.categorieId} placeholder="Choisir…" options={categories} error={errors.categorieId} onChange={(e) => set('categorieId', e.target.value)} />
        <SelectField label="Domaine d’intervention" value={v.domaineId} placeholder="Aucun" options={domaines} onChange={(e) => set('domaineId', e.target.value)} />
      </div>
      <TextAreaField label="Résumé" rows={3} value={v.resume} error={errors.resume} onChange={(e) => set('resume', e.target.value)}
        hint={<span className={`counter${len > RESUME_MAX ? ' counter--over' : ''}`}>Deux ou trois phrases. {len} sur {RESUME_MAX} caractères au maximum.</span>} />
      <TextAreaField label="Contenu complet" required rows={10} value={v.contenu} error={errors.contenu} onChange={(e) => set('contenu', e.target.value)} />
      <TextField label="Description de l’image (texte alternatif)" value={v.texteAlternatif} onChange={(e) => set('texteAlternatif', e.target.value)}
        hint="Décrivez l’image de couverture pour les personnes qui ne la voient pas. L’image s’ajoute depuis la page de l’actualité." />
      {creating && <NewFilesPicker files={files} onChange={setFiles} />}
      <div className="form-actions">
        <Button variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={() => go('draft')}>Enregistrer comme brouillon</Button>
        <Button type="submit" loading={busy === 'submit'} disabled={busy !== null && busy !== 'submit'}>Soumettre à la validation</Button>
        <Button variant="ghost" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}

export function NewsListPage() {
  usePageTitle('Mes actualités');
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<Intent | null>(null);
  const [formNotice, setFormNotice] = useState<Notice | null>(null);
  const [deleting, setDeleting] = useState<Actualite | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const f = useListParams();
  const query = { statutValidation: f.get('statut') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['news', query], queryFn: () => api<Paginated<Actualite>>(cheminProposition('news'), { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;

  async function create(v: NewsValues, intent: Intent, files: NewFiles) {
    setFormNotice(null); setBusy(intent);
    let created: Actualite;
    try { created = await api<Actualite>(cheminProposition('news'), { method: 'POST', body: payload(v) }); }
    catch (e) { setFormNotice(errorNotice(e, 'Enregistrement impossible')); setBusy(null); return; }
    // L'actualité existe : on ajoute les fichiers, puis on la soumet si demandé. Un échec n'annule rien.
    const failed = await uploadNewFiles(cheminProposition('news', created.id), files);
    let flash: keyof typeof FLASHES = 'draft';
    if (intent === 'submit') {
      try { await api(`${cheminProposition('news', created.id)}/submit`, { method: 'POST' }); flash = 'submit'; } catch { /* reste en brouillon */ }
    }
    rafraichir(qc, 'news');
    setBusy(null); setAdding(false);
    navigate(`/espace/actualites/${created.id}`, { state: { flash, failed } });
  }

  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Mes actualités</h1>
          <p>Proposez une actualité de votre organisation et suivez son traitement. La CAPH-CI la valide avant publication sur le site.</p>
        </div>
        <div className="page-head__actions"><Button onClick={() => { setFormNotice(null); setAdding(true); }}><Plus aria-hidden="true" size={18} />Proposer une actualité</Button></div>
      </header>
      <Flash notice={notice} />
      {adding && (
        <Modal title="Proposer une actualité" size="lg" onClose={() => setAdding(false)}>
          <p className="muted">Enregistrez un brouillon pour continuer plus tard, ou soumettez directement à la validation de la CAPH-CI.</p>
          <Flash notice={formNotice} />
          <NewsForm initial={emptyNews} creating busy={busy} onSave={(v, i, fl) => void create(v, i, fl)} onCancel={() => setAdding(false)} />
        </Modal>
      )}
      {deleting && <ConfirmDelete what="Actualité" title={deleting.titre} path={cheminProposition('news', deleting.id)} invalidate={['news']} onClose={() => setDeleting(null)} onDone={(n) => { setDeleting(null); setNotice(n); }} />}
      <div className="stack">
        <div className="panel">
          <p className="filtres__titre">Filtres</p>
          <div className="filters">
            <SelectField label="État" value={f.get('statut')} placeholder="Tous les états" options={OPTIONS_VALIDATION} onChange={(e) => f.set('statut', e.target.value)} />
          </div>
        </div>
        <div className="section-head" aria-live="polite">
          <h2>Mes propositions d’actualités</h2>
          {list.data && <p>{total} {total > 1 ? 'propositions' : 'proposition'}</p>}
        </div>
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && total === 0 && <p className="empty">{f.get('statut') ? 'Aucune proposition dans cet état.' : 'Vous n’avez pas encore proposé d’actualité. Utilisez « + Proposer une actualité » pour commencer.'}</p>}
        {list.data && total > 0 && (
          <ul className="card-grid">
            {list.data.items.map((n) => (
              <li key={n.id}>
                <article className="panel carte">
                  <div className="carte__haut"><span className="icon-tile" aria-hidden="true"><Newspaper size={20} /></span><ValidationBadge statut={n.statutValidation} /></div>
                  <h3 className="carte__titre"><Link to={`/espace/actualites/${n.id}`}>{n.titre}</Link></h3>
                  <p className="carte__meta">{n.categorie.libelle} · Modifiée le {formatDate(n.updatedAt)}{n.soumisPar ? ` par ${n.soumisPar.prenoms} ${n.soumisPar.nom}` : ''}</p>
                  {n.resume && <p className="carte__meta project-card__body">{n.resume}</p>}
                  {n.statutValidation === 'REFUSEE' && <p className="carte__meta"><strong>Refusée :</strong> {n.motifRefus}</p>}
                  {modifiable(n.statutValidation) && <ItemActions title={n.titre} onEdit={() => navigate(`/espace/actualites/${n.id}`, { state: { edit: true } })} onDelete={() => { setNotice(null); setDeleting(n); }} />}
                  {republiable(n.statutValidation) && (
                    <div className="form-actions item-actions">
                      <Button variant="secondary" className="btn--sm" aria-label={`Modifier la publication « ${n.titre} »`} onClick={() => navigate(`/espace/actualites/${n.id}`, { state: { edit: true } })}>Modifier la publication</Button>
                    </div>
                  )}
                  <div className="carte__bas"><LienFleche to={`/espace/actualites/${n.id}`} label={`Voir l’actualité « ${n.titre} »`}>Voir le détail</LienFleche></div>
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

export function NewsDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const st = useLocation().state as { flash?: keyof typeof FLASHES; failed?: string[]; edit?: boolean } | null;
  const [editing, setEditing] = useState(!!st?.edit);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState<Intent | null>(null);
  const [notice, setNotice] = useState<Notice | null>(st?.flash ? { kind: 'success', ...FLASHES[st.flash] } : null);
  const key = ['news', 'item', id];
  const q = useQuery({ queryKey: key, queryFn: () => api<Actualite>(cheminProposition('news', Number(id))), retry: false });
  usePageTitle(q.data?.titre ?? 'Actualité');

  async function save(v: NewsValues, intent: Intent) {
    setNotice(null); setBusy(intent);
    try {
      const a = await enregistrerProposition<Actualite>('news', payload(v), intent, Number(id));
      qc.setQueryData(key, a); rafraichir(qc, 'news'); setEditing(false);
      setNotice({ kind: 'success', ...flashEnregistrement(intent, q.data?.statutValidation === 'VALIDEE') });
    } catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); } finally { setBusy(null); }
  }
  async function submitNow() {
    setNotice(null); setBusy('submit');
    try { qc.setQueryData(key, await api<Actualite>(`${cheminProposition('news', Number(id))}/submit`, { method: 'POST' })); rafraichir(qc, 'news'); setNotice({ kind: 'success', ...FLASHES.submit }); }
    catch (e) { setNotice(errorNotice(e, 'Soumission impossible')); } finally { setBusy(null); }
  }

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Proposition introuvable</h1>
        <p>{q.error instanceof ApiError && q.error.status === 404 ? 'Cette proposition n’existe pas ou n’appartient pas à votre organisation.' : 'La proposition n’a pas pu être chargée.'}</p>
        <p><Link to="/espace/actualites">Retour à mes actualités</Link></p>
      </div>
    );
  }
  const n = q.data;
  const mayEdit = modifiable(n.statutValidation);
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{n.titre}</h1>
        <p className="tags"><ValidationBadge statut={n.statutValidation} /> <span className="badge badge--grey">{n.categorie.libelle}</span></p>
        <p className="item__meta">Créée le {formatDate(n.createdAt)}{n.soumisPar ? ` par ${n.soumisPar.prenoms} ${n.soumisPar.nom}` : ''}{n.valideeLe ? ` · Validée le ${formatDate(n.valideeLe)}` : ''}</p>
      </header>
      <Flash notice={notice} />
      {st?.failed && st.failed.length > 0 && <Alert kind="error" title="Certains fichiers n’ont pas pu être envoyés">{st.failed.join(', ')}. Ajoutez-les de nouveau depuis cette page.</Alert>}
      <ValidationAlert statut={n.statutValidation} motif={n.motifRefus} what="cette actualité" />
      {deleting && <ConfirmDelete what="Actualité" title={n.titre} path={cheminProposition('news', n.id)} invalidate={['news']} onClose={() => setDeleting(false)} onDone={() => navigate('/espace/actualites', { replace: true })} />}

      {editing ? (
        <section className="panel" aria-labelledby="edit">
          <h2 id="edit" className="panel__title">Modifier la proposition</h2>
          <NewsForm initial={toValues(n)} creating={false} busy={busy} onSave={(v, i) => void save(v, i)} onCancel={() => setEditing(false)} />
        </section>
      ) : (
        <section className="panel" aria-labelledby="txt">
          <h2 id="txt" className="panel__title">Contenu proposé</h2>
          {n.domaine && <p className="item__meta">Domaine : {n.domaine.titre}</p>}
          {n.resume && <p><strong>{n.resume}</strong></p>}
          <p className="prose">{n.contenu}</p>
          {mayEdit && (
            <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
              <Button loading={busy === 'submit'} onClick={() => void submitNow()}>{n.statutValidation === 'REFUSEE' ? 'Soumettre de nouveau' : 'Soumettre à la validation'}</Button>
              <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>Modifier la proposition</Button>
              <Button variant="ghost" onClick={() => setDeleting(true)}>Supprimer</Button>
            </div>
          )}
          {republiable(n.statutValidation) && (
            <div className="form-actions" style={{ marginTop: 'var(--space-4)' }}>
              <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>Modifier la publication</Button>
            </div>
          )}
        </section>
      )}
      <CoverEditor url={n.imageUrl} alt={n.texteAlternatif ?? n.titre} editable={mayEdit}
        onChange={async (imageUrl) => { qc.setQueryData(key, await api<Actualite>(cheminProposition('news', n.id), { method: 'PATCH', body: { imageUrl } })); }} />
      <Attachments basePath={cheminProposition('news', n.id)} queryKey={key} items={n.piecesJointes} editable={mayEdit} />
    </div>
  );
}
