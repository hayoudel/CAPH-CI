import { Check, FileText, Plus } from 'lucide-react';
import { LienFleche } from '../../ui/LienFleche';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError } from '../../api/client';
import type { Paginated, Rapport } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { typesRapport } from '../../lib/droits';
import { badgeRapport, formatDate, formatSize, STATUTS_RAPPORT, TYPES_RAPPORT } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { ACCEPT, Attachments, checkFile } from '../../ui/Attachments';
import { Button } from '../../ui/Button';
import { ConfirmDelete, ItemActions } from '../../ui/ConfirmDelete';
import { deposerFichier } from '../../ui/CoverEditor';
import { DownloadButton } from '../../ui/DownloadButton';
import { SelectField, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { Pager } from '../../ui/Pager';
import { Spinner } from '../../ui/Spinner';

const BASE = '/member/reports';
/** Un rapport se modifie avant sa lecture par la CAPH-CI, ou quand elle demande un complément. */
const modifiable = (r: Rapport) => r.statut === 'SOUMIS' || r.statut === 'A_COMPLETER';

export interface RapportValues { type: string; titre: string; periode: string; description: string }
export const emptyRapport: RapportValues = { type: '', titre: '', periode: '', description: '' };

export function validateRapport(v: RapportValues, fichier: File | null, creating: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.type) e.type = 'Choisissez le type de rapport.';
  if (v.titre.trim().length < 3) e.titre = 'Le titre doit contenir au moins 3 caractères.';
  else if (v.titre.trim().length > 200) e.titre = 'Le titre ne peut pas dépasser 200 caractères.';
  if (!v.periode.trim()) e.periode = 'Indiquez la période couverte. Exemple : 2026, 1er semestre 2026.';
  if (v.description.trim().length > 2000) e.description = 'La description ne peut pas dépasser 2 000 caractères.';
  if (creating && !fichier) e.fichier = 'Choisissez le fichier du rapport.';
  if (fichier) { const p = checkFile(fichier); if (p) e.fichier = p; }
  return e;
}

/** Dépose le fichier (privé) puis crée ou modifie le rapport. */
async function enregistrer(v: RapportValues, fichier: File | null, id?: number) {
  const f = fichier ? await deposerFichier(fichier, true) : null;
  const fichierChamps = f ? { fichierUrl: f.url, nomFichier: f.nomFichier, mimeType: f.mimeType, taille: f.taille } : {};
  const commun = { titre: v.titre.trim(), periode: v.periode.trim(), description: v.description.trim() || undefined, ...fichierChamps };
  return id
    ? api<Rapport>(`${BASE}/${id}`, { method: 'PATCH', body: commun })
    : api<Rapport>(BASE, { method: 'POST', body: { type: v.type, ...commun } });
}

function RapportForm({ initial, creating, busy, onSubmit, onCancel }: {
  initial: RapportValues; creating: boolean; busy: boolean; onSubmit: (v: RapportValues, fichier: File | null) => void; onCancel: () => void;
}) {
  const { user } = useAuth();
  const fileId = useId();
  const [v, setV] = useState(initial);
  const [fichier, setFichier] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof RapportValues>(k: K, val: RapportValues[K]) => setV((p) => ({ ...p, [k]: val }));
  function submit(ev: FormEvent) {
    ev.preventDefault();
    const e = validateRapport(v, fichier, creating);
    setErrors(e);
    if (Object.keys(e).length) { setTimeout(() => document.getElementById('form-errors')?.focus(), 0); return; }
    onSubmit(v, fichier);
  }
  return (
    <form onSubmit={submit} noValidate className="stack">
      {Object.keys(errors).length > 0 && (
        <div id="form-errors" tabIndex={-1}><Alert kind="error" title="Le formulaire contient des erreurs"><ul>{Object.values(errors).map((m) => <li key={m}>{m}</li>)}</ul></Alert></div>
      )}
      <SelectField label="Type de rapport" required value={v.type} placeholder="Choisir…" error={errors.type} disabled={!creating}
        options={typesRapport(user).map((t) => ({ value: t, label: TYPES_RAPPORT[t] }))} onChange={(e) => set('type', e.target.value)} />
      <TextField label="Titre" required value={v.titre} error={errors.titre} onChange={(e) => set('titre', e.target.value)} />
      <TextField label="Période couverte" required value={v.periode} error={errors.periode} onChange={(e) => set('periode', e.target.value)} hint="Exemple : 2026, 1er semestre 2026." />
      <TextAreaField label="Description" rows={4} value={v.description} error={errors.description} onChange={(e) => set('description', e.target.value)} hint="Facultatif." />
      <div className="field">
        <label className="field__label" htmlFor={fileId}>{creating ? 'Fichier du rapport' : 'Remplacer le fichier (facultatif)'}{creating && <span className="field__req" aria-hidden="true"> *</span>}</label>
        <input id={fileId} className="file-input" type="file" accept={ACCEPT} aria-invalid={errors.fichier ? true : undefined} onChange={(e) => setFichier(e.target.files?.[0] ?? null)} />
        <div className="field__hint">PDF, Word, Excel ou image, 10 Mo au plus. Vous pourrez ajouter des annexes ensuite.</div>
        {errors.fichier && <p className="field__error">{errors.fichier}</p>}
      </div>
      <div className="row">
        <Button type="submit" loading={busy}>{creating ? 'Transmettre le rapport' : 'Enregistrer les modifications'}</Button>
        <Button variant="secondary" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}

export function RapportsPage() {
  usePageTitle('Rapports');
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Rapport | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [formNotice, setFormNotice] = useState<Notice | null>(null);
  const f = useListParams();
  const query = { statut: f.get('statut') || undefined, type: f.get('type') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['rapports', query], queryFn: () => api<Paginated<Rapport>>(BASE, { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  const create = useMutation({
    mutationFn: ({ v, fichier }: { v: RapportValues; fichier: File | null }) => enregistrer(v, fichier),
    onSuccess: (r) => { void qc.invalidateQueries({ queryKey: ['rapports'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); navigate(`/espace/rapports/${r.id}`, { state: { flash: 'created' } }); },
    onError: (e) => setFormNotice(errorNotice(e, 'Transmission impossible')),
  });
  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Rapports</h1>
          <p>Les rapports que votre organisation a transmis à la CAPH-CI et leur état de traitement.</p>
        </div>
        <div className="page-head__actions"><Button onClick={() => { setFormNotice(null); setAdding(true); }}><Plus aria-hidden="true" size={18} />Transmettre un rapport</Button></div>
      </header>
      <Flash notice={notice} />
      {adding && (
        <Modal title="Transmettre un rapport" onClose={() => setAdding(false)}>
          <Flash notice={formNotice} />
          <RapportForm initial={emptyRapport} creating busy={create.isPending} onSubmit={(v, fichier) => { setFormNotice(null); create.mutate({ v, fichier }); }} onCancel={() => setAdding(false)} />
        </Modal>
      )}
      {deleting && <ConfirmDelete what="Rapport" title={deleting.titre} path={`${BASE}/${deleting.id}`} invalidate={['rapports']} onClose={() => setDeleting(null)} onDone={(n) => { setDeleting(null); setNotice(n); }} note="Le rapport et ses pièces jointes seront définitivement supprimés." />}
      <div className="stack">
        <div className="panel">
          <p className="filtres__titre">Filtres</p>
          <div className="filters">
            <SelectField label="État" value={f.get('statut')} placeholder="Tous les états" options={Object.entries(STATUTS_RAPPORT).map(([value, label]) => ({ value, label }))} onChange={(e) => f.set('statut', e.target.value)} />
            <SelectField label="Type" value={f.get('type')} placeholder="Tous les types" options={Object.entries(TYPES_RAPPORT).map(([value, label]) => ({ value, label }))} onChange={(e) => f.set('type', e.target.value)} />
          </div>
        </div>
        <div className="section-head" aria-live="polite">
          <h2>Rapports transmis</h2>
          {list.data && <p>{total} {total > 1 ? 'rapports' : 'rapport'}</p>}
        </div>
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && total === 0 && <p className="empty">{f.has('statut', 'type') ? 'Aucun rapport ne correspond.' : 'Vous n’avez pas encore transmis de rapport.'}</p>}
        {list.data && total > 0 && (
          <ul className="stack-list">
            {list.data.items.map((r) => (
              <li key={r.id}>
                <article className="panel ligne">
                  <span className="icon-tile" aria-hidden="true"><FileText size={20} /></span>
                  <div className="ligne__corps">
                    <h3 className="carte__titre"><Link to={`/espace/rapports/${r.id}`}>{r.titre}</Link></h3>
                    <p className="carte__meta">{TYPES_RAPPORT[r.type]} · Période : {r.periode} · Transmis le {formatDate(r.createdAt)}{r.soumisPar ? ` par ${r.soumisPar.prenoms} ${r.soumisPar.nom}` : ''}</p>
                    {r.statut === 'A_COMPLETER' && <p style={{ margin: 'var(--space-1) 0 0' }}><strong>À compléter :</strong> {r.commentaire}</p>}
                  </div>
                  <div className="ligne__fin">
                  <span className={badgeRapport(r.statut)}>{r.statut === 'VALIDE' && <Check aria-hidden="true" size={14} />}{STATUTS_RAPPORT[r.statut]}</span>
                  <LienFleche to={`/espace/rapports/${r.id}`} label={`Voir le rapport « ${r.titre} »`}>Voir le rapport</LienFleche>
                  {modifiable(r) && <ItemActions title={r.titre} onEdit={() => navigate(`/espace/rapports/${r.id}`, { state: { edit: true } })} onDelete={r.statut === 'SOUMIS' ? () => { setNotice(null); setDeleting(r); } : () => navigate(`/espace/rapports/${r.id}`)} />}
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

export function RapportDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const st = useLocation().state as { flash?: string; edit?: boolean } | null;
  const [editing, setEditing] = useState(!!st?.edit);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(st?.flash === 'created' ? { kind: 'success', title: 'Rapport transmis à la CAPH-CI', text: 'Vous pouvez ajouter des annexes ci-dessous.' } : null);
  const key = ['rapport', id];
  const q = useQuery({ queryKey: key, queryFn: () => api<Rapport>(`${BASE}/${id}`), retry: false });
  usePageTitle(q.data?.titre ?? 'Rapport');
  const m = useMutation({
    mutationFn: ({ v, fichier }: { v: RapportValues; fichier: File | null }) => enregistrer(v, fichier, Number(id)),
    onSuccess: (r) => {
      const etait = q.data?.statut;
      qc.setQueryData(key, r); void qc.invalidateQueries({ queryKey: ['rapports'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); setEditing(false);
      setNotice({ kind: 'success', title: 'Modifications enregistrées', text: etait === 'A_COMPLETER' ? 'Le rapport complété a été renvoyé à la CAPH-CI.' : undefined });
    },
    onError: (e) => setNotice(errorNotice(e, 'Enregistrement impossible')),
  });

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="stack">
        <h1>Rapport introuvable</h1>
        <p>{q.error instanceof ApiError && q.error.status === 404 ? 'Ce rapport n’existe pas ou n’est pas accessible avec votre rôle.' : 'Le rapport n’a pas pu être chargé.'}</p>
        <p><Link to="/espace/rapports">Retour aux rapports</Link></p>
      </div>
    );
  }
  const r = q.data;
  const mayEdit = modifiable(r);
  return (
    <div className="stack">
      <header className="page-head">
        <h1>{r.titre}</h1>
        <p className="tags"><span className="badge badge--grey">{TYPES_RAPPORT[r.type]}</span> <span className={badgeRapport(r.statut)}>{r.statut === 'VALIDE' && <Check aria-hidden="true" size={14} />}{STATUTS_RAPPORT[r.statut]}</span></p>
      </header>
      <Flash notice={notice} />
      {deleting && <ConfirmDelete what="Rapport" title={r.titre} path={`${BASE}/${r.id}`} invalidate={['rapports']} onClose={() => setDeleting(false)} onDone={() => navigate('/espace/rapports', { replace: true })} note="Le rapport et ses pièces jointes seront définitivement supprimés." />}
      {r.statut === 'A_COMPLETER' && <Alert kind="error" title="La CAPH-CI demande un complément">{r.commentaire ?? 'Merci de compléter ce rapport.'} Modifiez le rapport : il sera renvoyé automatiquement à l’enregistrement.</Alert>}
      {r.statut === 'VALIDE' && <Alert kind="success" title="Rapport validé">La CAPH-CI a validé ce rapport{r.traiteLe ? ` le ${formatDate(r.traiteLe)}` : ''}.{r.commentaire ? ` ${r.commentaire}` : ''}</Alert>}
      {r.statut === 'EN_LECTURE' && <Alert kind="info" title="Rapport en cours de lecture">Il ne peut plus être modifié.</Alert>}

      {editing ? (
        <section className="panel" aria-labelledby="edit">
          <h2 id="edit" className="panel__title">Modifier le rapport</h2>
          <RapportForm initial={{ type: r.type, titre: r.titre, periode: r.periode, description: r.description ?? '' }} creating={false} busy={m.isPending}
            onSubmit={(v, fichier) => { setNotice(null); m.mutate({ v, fichier }); }} onCancel={() => setEditing(false)} />
        </section>
      ) : (
        <section className="panel" aria-labelledby="infos">
          <h2 id="infos" className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><FileText size={18} /></span>Informations</h2>
          <dl className="fiche">
            <div><dt>Type</dt><dd>{TYPES_RAPPORT[r.type]}</dd></div>
            <div><dt>Période couverte</dt><dd>{r.periode}</dd></div>
            <div><dt>Transmis le</dt><dd>{formatDate(r.createdAt)}</dd></div>
            <div><dt>Transmis par</dt><dd>{r.soumisPar ? `${r.soumisPar.prenoms} ${r.soumisPar.nom}` : '—'}</dd></div>
          </dl>
          {r.description && <><h3 className="fiche__soustitre">Description</h3><p className="prose">{r.description}</p></>}
          <div className="fichier">
            <span className="icon-tile icon-tile--sm" aria-hidden="true"><FileText size={18} /></span>
            <span className="ligne__corps"><strong>{r.nomFichier}</strong><span className="carte__meta" style={{ display: 'block' }}>{formatSize(r.taille)}</span></span>
            <DownloadButton path={`${BASE}/${r.id}/download`} name={r.nomFichier} label="Télécharger le rapport" />
          </div>
          <div className="form-actions">
            {mayEdit && <Button variant="secondary" onClick={() => { setNotice(null); setEditing(true); }}>Modifier le rapport</Button>}
            {r.statut === 'SOUMIS' && <Button variant="ghost" onClick={() => { setNotice(null); setDeleting(true); }}>Supprimer le rapport</Button>}
          </div>
        </section>
      )}
      <Attachments basePath={`${BASE}/${r.id}`} queryKey={key} items={r.piecesJointes} editable={mayEdit} />
    </div>
  );
}
