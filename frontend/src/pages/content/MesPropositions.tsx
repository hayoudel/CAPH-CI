import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import type { Paginated, Proposition } from '../../api/types';
import { enExamen, formatDate, modifiable, republiable } from '../../lib/format';
import { useListParams } from '../../lib/useListParams';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { ConfirmDelete } from '../../ui/ConfirmDelete';
import { SelectField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Pager } from '../../ui/Pager';
import { OPTIONS_VALIDATION, ValidationBadge } from '../../ui/Review';
import { Spinner } from '../../ui/Spinner';
import { cheminProposition, FLASHES, rafraichir, type TypeProposition } from './propositions';

/** Bascule « Publiés / Mes propositions » d'une rubrique. */
export function Vues({ vue, onChange, publies }: { vue: 'publies' | 'propositions'; onChange: (v: 'publies' | 'propositions') => void; publies: string }) {
  return (
    <ul className="chips" aria-label="Afficher">
      <li><button type="button" className="chip" aria-pressed={vue === 'publies'} onClick={() => onChange('publies')}>{publies}</button></li>
      <li><button type="button" className="chip" aria-pressed={vue === 'propositions'} onClick={() => onChange('propositions')}>Mes propositions</button></li>
    </ul>
  );
}

/**
 * Liste des propositions de l'OPH pour un type (brouillon → soumise → validée ou refusée), avec soumission, modification et suppression.
 * `details` affiche le contenu propre au type ; `onEdit` ouvre le formulaire de la page.
 */
export function MesPropositions<T extends Proposition>({ type, what, details, onEdit, notice, setNotice }: {
  type: TypeProposition; what: string; details: (p: T) => ReactNode; onEdit: (p: T) => void; notice: Notice | null; setNotice: (n: Notice | null) => void;
}) {
  const qc = useQueryClient();
  const f = useListParams('p_');
  const [deleting, setDeleting] = useState<T | null>(null);
  const query = { statutValidation: f.get('statut') || undefined, page: f.page, limit: 10 };
  const list = useQuery({ queryKey: [type, 'propositions', query], queryFn: () => api<Paginated<T>>(cheminProposition(type), { query }), placeholderData: (p) => p });
  const soumettre = useMutation({
    mutationFn: (p: T) => api(`${cheminProposition(type, p.id)}/submit`, { method: 'POST' }),
    onSuccess: () => { rafraichir(qc, type); setNotice({ kind: 'success', ...FLASHES.submit }); },
    onError: (e) => setNotice(errorNotice(e, 'Soumission impossible')),
  });
  const total = list.data?.meta.total ?? 0;
  return (
    <>
      <Flash notice={notice} />
      {deleting && <ConfirmDelete what={what} title={deleting.titre} path={cheminProposition(type, deleting.id)} invalidate={[type]} onClose={() => setDeleting(null)} onDone={(n) => { setDeleting(null); setNotice(n); }} />}
      {(!list.data || total > 0 || f.get('statut')) && (
        <div className="panel"><div className="filters">
          <SelectField label="État" value={f.get('statut')} placeholder="Tous les états" options={OPTIONS_VALIDATION} onChange={(e) => f.set('statut', e.target.value)} />
        </div></div>
      )}
      <div aria-live="polite">
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && <p><strong>{total}</strong> {total > 1 ? 'propositions' : 'proposition'}</p>}
      </div>
      {list.data && total === 0 && <p className="empty">{f.get('statut') ? 'Aucune proposition dans cet état.' : 'Votre organisation n’a encore rien proposé ici.'}</p>}
      {list.data && total > 0 && (
        <ul className="stack-list">
          {list.data.items.map((p) => (
            <li key={p.id}>
              <article className="panel">
                <h2 className="panel__title">{p.titre}</h2>
                <p className="item__meta"><ValidationBadge statut={p.statutValidation} /> Modifiée le {formatDate(p.updatedAt)}{p.soumisPar ? ` par ${p.soumisPar.prenoms} ${p.soumisPar.nom}` : ''}</p>
                {details(p)}
                {p.statutValidation === 'REFUSEE' && <p style={{ margin: 0 }}><strong>Refusée :</strong> {p.motifRefus} Corrigez puis soumettez de nouveau.</p>}
                {p.statutValidation === 'EN_ATTENTE' && <p className="item__meta" style={{ margin: 0 }}>En cours d’examen par la CAPH-CI : vous pouvez encore la modifier.</p>}
                {modifiable(p.statutValidation) && (
                  <div className="form-actions item-actions">
                    <Button className="btn--sm" loading={soumettre.isPending && soumettre.variables?.id === p.id} onClick={() => { setNotice(null); soumettre.mutate(p); }}>
                      {p.statutValidation === 'REFUSEE' ? 'Soumettre de nouveau' : 'Soumettre à la validation'}
                    </Button>
                    <Button variant="secondary" className="btn--sm" aria-label={`Modifier « ${p.titre} »`} onClick={() => { setNotice(null); onEdit(p); }}>Modifier</Button>
                    <Button variant="ghost" className="btn--sm" aria-label={`Supprimer « ${p.titre} »`} onClick={() => { setNotice(null); setDeleting(p); }}>Supprimer</Button>
                  </div>
                )}
                {(republiable(p.statutValidation) || enExamen(p.statutValidation)) && (
                  <div className="form-actions item-actions">
                    <Button variant="secondary" className="btn--sm" aria-label={`Modifier « ${p.titre} »`} onClick={() => { setNotice(null); onEdit(p); }}>{enExamen(p.statutValidation) ? 'Modifier la proposition' : 'Modifier la publication'}</Button>
                  </div>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={list.data?.meta.totalPages ?? 1} onPage={(pg) => f.set('page', String(pg))} />
    </>
  );
}

/** Boutons du formulaire d'une proposition : brouillon, soumission, annulation. */
export function BoutonsProposition({ busy, onDraft, onCancel }: { busy: 'draft' | 'submit' | null; onDraft: () => void; onCancel: () => void }) {
  return (
    <div className="form-actions">
      <Button variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={onDraft}>Enregistrer comme brouillon</Button>
      <Button type="submit" loading={busy === 'submit'} disabled={busy === 'draft'}>Soumettre à la validation</Button>
      <Button variant="ghost" onClick={onCancel}>Annuler</Button>
    </div>
  );
}

/**
 * Bouton « Modifier la publication » d'un élément publié de la liste : affiché seulement si l'élément appartient à l'OPH du membre.
 * Il charge la proposition correspondante puis ouvre le formulaire de la page (`onEdit`).
 * Modifier une publication validée la retire du site jusqu'à la nouvelle validation de la CAPH-CI.
 */
export function ModifierPublication<T extends Proposition>({ type, id, adherentId, titre, onEdit }: {
  type: TypeProposition; id: number; adherentId: number | undefined; titre: string; onEdit: (p: T) => void;
}) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  if (!user?.adherentId || adherentId !== user.adherentId) return null;
  async function ouvrir() {
    setBusy(true); setErreur(null);
    try { onEdit(await api<T>(cheminProposition(type, id))); }
    catch (e) { setErreur(e instanceof Error ? e.message : 'Ouverture impossible.'); }
    finally { setBusy(false); }
  }
  return (
    <div className="item-actions">
      <Button variant="secondary" className="btn--sm" loading={busy} aria-label={`Modifier la publication « ${titre} »`} onClick={() => void ouvrir()}>Modifier la publication</Button>
      <p className="item__meta" style={{ margin: 'var(--space-1) 0 0' }}>Votre publication : elle sera retirée du site jusqu’à la nouvelle validation de la CAPH-CI.</p>
      {erreur && <p role="alert" className="item__meta" style={{ margin: 0 }}>{erreur}</p>}
    </div>
  );
}
