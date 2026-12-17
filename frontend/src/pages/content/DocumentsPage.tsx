import { FileText, FolderOpen, Plus } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../../api/client';
import type { DocumentMembre, DocumentPropose, Paginated } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { formatDate, formatSize, VISIBILITES } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { Button } from '../../ui/Button';
import { deposerFichier } from '../../ui/CoverEditor';
import { DownloadButton } from '../../ui/DownloadButton';
import { SelectField, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { Pager } from '../../ui/Pager';
import { Spinner } from '../../ui/Spinner';
import { BoutonsProposition, MesPropositions, Vues } from './MesPropositions';
import { cheminProposition, enregistrerProposition, flashEnregistrement, nettoyer, rafraichir, type Intent } from './propositions';

function DocumentForm({ edit, onClose, onDone }: { edit?: DocumentPropose; onClose: () => void; onDone: (n: Notice) => void }) {
  const qc = useQueryClient();
  const fileId = useId();
  const categories = useOptions('CATEGORIE_DOCUMENT');
  const [f, setF] = useState({ titre: edit?.titre ?? '', description: edit?.description ?? '', categorieId: edit ? String(edit.categorie.id) : '', visibilite: edit?.visibilite ?? 'MEMBRES', annee: edit?.annee ? String(edit.annee) : '' });
  const [fichier, setFichier] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<Intent | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  async function go(intent: Intent) {
    const next: Record<string, string> = {};
    if (f.titre.trim().length < 2) next.titre = 'Le titre est obligatoire.';
    if (!f.categorieId) next.categorieId = 'Choisissez une catégorie.';
    if (f.annee && !/^(19|20|21)\d{2}$/.test(f.annee)) next.annee = 'Année invalide. Exemple : 2026';
    if (!edit && !fichier) next.fichier = 'Choisissez le fichier.';
    if (fichier) { const p = checkFile(fichier); if (p) next.fichier = p; }
    setErrors(next);
    if (Object.keys(next).length) { setNotice({ kind: 'error', title: 'Le formulaire contient des erreurs', text: 'Corrigez les champs signalés.' }); return; }
    setNotice(null); setBusy(intent);
    try {
      const depot = fichier ? await deposerFichier(fichier, true) : null;
      await enregistrerProposition('documents', {
        ...nettoyer({ titre: f.titre, description: f.description, visibilite: f.visibilite }),
        categorieId: Number(f.categorieId), annee: f.annee ? Number(f.annee) : null,
        ...(depot ? { fichierUrl: depot.url, nomFichier: depot.nomFichier, mimeType: depot.mimeType, taille: depot.taille } : {}),
      }, intent, edit?.id);
      rafraichir(qc, 'documents');
      onDone({ kind: 'success', ...flashEnregistrement(intent, edit?.statutValidation === 'VALIDEE') });
    } catch (e) { setNotice(errorNotice(e, 'Enregistrement impossible')); setBusy(null); }
  }

  return (
    <Modal title={edit ? 'Modifier le document' : 'Proposer un document'} onClose={onClose}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void go('submit'); }} noValidate>
        <p className="muted">Il sera mis à disposition après validation par la CAPH-CI.</p>
        <Flash notice={notice} />
        <TextField label="Titre" required value={f.titre} onChange={(e) => set('titre', e.target.value)} error={errors.titre} />
        <TextAreaField label="Description" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} hint="Facultatif. 1 000 caractères au plus." />
        <div className="form-grid">
          <SelectField label="Catégorie" required value={f.categorieId} placeholder="Choisir…" options={categories} error={errors.categorieId} onChange={(e) => set('categorieId', e.target.value)} />
          <SelectField label="Qui pourra le consulter" value={f.visibilite} options={[{ value: 'MEMBRES', label: 'Les membres seulement' }, { value: 'PUBLIC', label: 'Tout le monde (site public)' }]} onChange={(e) => set('visibilite', e.target.value)} />
          <TextField label="Année" inputMode="numeric" value={f.annee} onChange={(e) => set('annee', e.target.value)} error={errors.annee} hint="Facultatif." />
        </div>
        <div className="field">
          <label className="field__label" htmlFor={fileId}>{edit ? `Remplacer le fichier (actuel : ${edit.nomFichier})` : 'Fichier'}{!edit && <span className="field__req" aria-hidden="true"> *</span>}</label>
          <input id={fileId} className="file-input" type="file" accept={ACCEPT} aria-invalid={errors.fichier ? true : undefined} onChange={(e) => setFichier(e.target.files?.[0] ?? null)} />
          <div className="field__hint">PDF, Word, Excel, PowerPoint ou image, 10 Mo au plus.</div>
          {errors.fichier && <p className="field__error">{errors.fichier}</p>}
        </div>
        <BoutonsProposition busy={busy} onDraft={() => void go('draft')} onCancel={onClose} />
      </form>
    </Modal>
  );
}

function Bibliotheque({ onglets }: { onglets?: ReactNode }) {
  const f = useListParams();
  const categories = useOptions('CATEGORIE_DOCUMENT');
  const [text, setText] = useState(f.get('q'));
  const query = { q: f.get('q') || undefined, categorieId: f.get('categorieId') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: ['documents', query], queryFn: () => api<Paginated<DocumentMembre>>('/member/documents', { query }), placeholderData: (p) => p });
  const total = list.data?.meta.total ?? 0;
  const hasFilter = f.has('q', 'categorieId');
  return (
    <>
      <form className="panel" role="search" aria-label="Rechercher un document" onSubmit={(e) => { e.preventDefault(); f.set('q', text.trim()); }}>
        {onglets && <div className="panel__onglets">{onglets}</div>}
        <p className="filtres__titre">Rechercher un document</p>
        <div className="filters">
          <TextField label="Titre ou description" type="search" value={text} onChange={(e) => setText(e.target.value)} />
          <SelectField label="Catégorie" value={f.get('categorieId')} placeholder="Toutes les catégories" options={categories} onChange={(e) => f.set('categorieId', e.target.value)} />
        </div>
        <div className="row row--end">
          {hasFilter && <Button variant="secondary" onClick={() => { setText(''); f.reset(); }}>Effacer la recherche</Button>}
          <Button type="submit">Rechercher</Button>
        </div>
      </form>
      <div className="section-head" aria-live="polite">
        <h2>Bibliothèque</h2>
        {list.data && <p>{total} {total > 1 ? 'documents trouvés' : 'document trouvé'}</p>}
      </div>
      {list.isLoading && <Spinner />}
      {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
      {list.data && total === 0 && <p className="empty">{hasFilter ? 'Aucun document ne correspond à votre recherche.' : 'Aucun document n’est disponible pour le moment.'}</p>}
      {list.data && total > 0 && (
        <ul className="stack-list">
          {list.data.items.map((d) => (
            <li key={d.id}>
              <article className="panel ligne">
                <span className="icon-tile" aria-hidden="true"><FileText size={20} /></span>
                <div className="ligne__corps">
                  <h3 className="carte__titre">{d.titre}</h3>
                  <p className="carte__meta">
                    {d.categorie.libelle} · {d.annee ? `${d.annee} · ` : ''}Mis en ligne le {formatDate(d.createdAt)} — {d.nomFichier} ({formatSize(d.taille)})
                    {d.adherent ? ` · Proposé par ${d.adherent.sigle ?? d.adherent.denomination}` : ''}
                  </p>
                  {d.description && <p className="carte__meta" style={{ marginTop: 'var(--space-1)' }}>{d.description}</p>}
                </div>
                <div className="ligne__fin">
                  {d.visibilite === 'MEMBRES' && <span className="badge badge--orange">Réservé aux membres</span>}
                  <DownloadButton path={`/member/documents/${d.id}/download`} name={d.nomFichier} label={`Télécharger « ${d.titre} »`} />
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

export function DocumentsPage() {
  usePageTitle('Documents');
  const { can } = useAuth();
  const proposer = can('propositions');
  const f = useListParams();
  const vue = proposer && f.get('vue') === 'propositions' ? 'propositions' : 'publies';
  const [form, setForm] = useState<{ edit?: DocumentPropose } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const onglets = proposer ? <Vues vue={vue} publies="Bibliothèque" onChange={(v) => f.set('vue', v === 'publies' ? '' : v)} /> : undefined;
  return (
    <>
      <header className="page-head page-head--actions">
        <div>
          <h1>Documents</h1>
          <p>Guides, formulaires, comptes rendus et ressources mis à disposition des membres.</p>
        </div>
        {proposer && <div className="page-head__actions"><Button onClick={() => { setNotice(null); setForm({}); }}><Plus aria-hidden="true" size={18} />Proposer un document</Button></div>}
      </header>
      {form && <DocumentForm edit={form.edit} onClose={() => setForm(null)} onDone={(n) => { setForm(null); setNotice(n); f.set('vue', 'propositions'); }} />}
      <div className="stack">
        {vue === 'publies' ? <Bibliotheque onglets={onglets} /> : (
          <MesPropositions<DocumentPropose> type="documents" onglets={onglets} icon={FolderOpen} what="Document" notice={notice} setNotice={setNotice} onEdit={(p) => setForm({ edit: p })}
            details={(p) => (
              <>
                <p className="item__meta" style={{ margin: 0 }}>{p.categorie.libelle} · {VISIBILITES[p.visibilite]} · {p.nomFichier} ({formatSize(p.taille)})</p>
                <DownloadButton path={`${cheminProposition('documents', p.id)}/download`} name={p.nomFichier} label="Télécharger" />
              </>
            )} />
        )}
      </div>
    </>
  );
}
