import { Check, Plus } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../../api/client';
import type { MembreEquipe } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { formatDate } from '../../lib/format';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { SelectField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Modal } from '../../ui/Modal';
import { Spinner } from '../../ui/Spinner';

/** Rôles que le Représentant habilité attribue (le Représentant est nommé par la CAPH-CI). */
const ROLES = [
  { value: 'SECRETAIRE_GENERAL', label: 'Secrétaire général : actualités, événements, rapports d’activité' },
  { value: 'TRESORIER', label: 'Trésorier : cotisations et rapports financiers' },
];
const STATUS: Record<string, { label: string; cls: string }> = {
  ACTIF: { label: 'Compte actif', cls: 'badge--green' },
  INVITE: { label: 'Invitation envoyée', cls: 'badge--orange' },
  SUSPENDU: { label: 'Retiré de l’équipe', cls: 'badge--grey' },
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const empty = { prenoms: '', nom: '', email: '', fonction: '', role: 'SECRETAIRE_GENERAL' };

export function TeamPage() {
  usePageTitle('Mon équipe');
  const { can } = useAuth();
  const manage = can('gestion');
  const qc = useQueryClient();
  const key = ['org', 'members'];
  const list = useQuery({ queryKey: key, queryFn: () => api<MembreEquipe[]>('/member/organization/members') });

  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof empty, string>>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const [inviting, setInviting] = useState(false);
  const [formNotice, setFormNotice] = useState<Notice | null>(null);

  function openInvite() { setForm(empty); setErrors({}); setFormNotice(null); setInviting(true); }
  const refresh = () => qc.invalidateQueries({ queryKey: key });

  const invite = useMutation({
    mutationFn: (f: typeof empty) => api('/member/organization/members', { method: 'POST', body: { ...f, fonction: f.fonction || undefined } }),
    onSuccess: () => { setInviting(false); setNotice({ kind: 'success', title: 'Invitation envoyée', text: `Un e-mail a été envoyé à ${form.email} pour activer son compte.` }); setForm(empty); void refresh(); },
    onError: (e) => setFormNotice(errorNotice(e, 'Invitation impossible')),
  });
  const changeRole = useMutation({
    mutationFn: (v: { id: number; role: string }) => api(`/member/organization/members/${v.id}`, { method: 'PATCH', body: { role: v.role } }),
    onSuccess: () => { setNotice({ kind: 'success', title: 'Rôle modifié', text: 'La personne devra se reconnecter.' }); void refresh(); },
    onError: (e) => setNotice(errorNotice(e, 'Modification impossible')),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api(`/member/organization/members/${id}`, { method: 'DELETE' }),
    onSuccess: () => { setRemoving(null); setNotice({ kind: 'success', title: 'Personne retirée de l’équipe', text: 'Son compte a été désactivé.' }); void refresh(); },
    onError: (e) => { setRemoving(null); setNotice(errorNotice(e, 'Retrait impossible')); },
  });
  const resend = useMutation({
    mutationFn: (id: number) => api(`/member/organization/members/${id}/resend-invitation`, { method: 'POST' }),
    onSuccess: () => setNotice({ kind: 'success', title: 'Invitation renvoyée' }),
    onError: (e) => setNotice(errorNotice(e, 'Envoi impossible')),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setFormNotice(null);
    const next: typeof errors = {};
    if (!form.prenoms.trim()) next.prenoms = 'Saisissez les prénoms.';
    if (!form.nom.trim()) next.nom = 'Saisissez le nom.';
    if (!form.email.trim()) next.email = 'Saisissez l’adresse e-mail.';
    else if (!EMAIL.test(form.email.trim())) next.email = 'Adresse e-mail invalide. Exemple : nom@association.ci';
    setErrors(next);
    if (Object.keys(next).length) { setFormNotice({ kind: 'error', title: 'Le formulaire contient des erreurs', text: 'Corrigez les champs signalés.' }); return; }
    invite.mutate({ ...form, email: form.email.trim().toLowerCase(), prenoms: form.prenoms.trim(), nom: form.nom.trim(), fonction: form.fonction.trim() });
  }

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const members = list.data ?? [];

  return (
    <div className="stack">
      <div className="page-head page-head--actions">
        <div>
          <h1>Mon équipe</h1>
          <p>{manage ? 'Les personnes de votre organisation qui utilisent cet espace. Vous pouvez inviter un Secrétaire général et un Trésorier.' : 'Les personnes de votre organisation qui utilisent cet espace.'}</p>
        </div>
        {manage && <div className="page-head__actions"><Button onClick={openInvite}><Plus aria-hidden="true" size={18} />Inviter un membre</Button></div>}
      </div>

      <Flash notice={notice} />

      <section aria-labelledby="liste">
        <div className="section-head">
          <h2 id="liste">Personnes de l’équipe</h2>
          {list.data && <p>{members.length} {members.length > 1 ? 'personnes' : 'personne'}</p>}
        </div>
        {list.isLoading && <Spinner />}
        {list.isError && <Alert kind="error" title="Chargement impossible">{list.error.message}</Alert>}
        {list.data && (
          <ul className="stack-list">
            {members.map((m) => {
              const locked = m.estMoi || m.role === 'REPRESENTANT_HABILITE' || m.statut === 'SUSPENDU';
              const name = `${m.prenoms} ${m.nom}`;
              const st = STATUS[m.statut];
              return (
                <li key={m.id} className="panel">
                  <div className="ligne">
                    <span className={`avatar${m.estMoi ? ' avatar--vert' : ''}`} aria-hidden="true">{`${m.prenoms?.[0] ?? ''}${m.nom?.[0] ?? ''}`.toUpperCase()}</span>
                    <div className="ligne__corps">
                      <h3 className="carte__titre">{name}{m.estMoi && ' (vous)'}</h3>
                      <p className="carte__meta">
                        {m.roleLibelle}{m.fonction ? ` · ${m.fonction}` : ''}{manage ? ` · ${m.email}` : ''}
                        {m.derniereConnexion ? ` · dernière connexion le ${formatDate(m.derniereConnexion)}` : ''}
                      </p>
                    </div>
                    {manage && st && <span className={`badge ${st.cls}`}>{m.statut === 'ACTIF' && <Check aria-hidden="true" size={14} />}{st.label}</span>}
                  </div>
                  {manage && !locked && (
                    <div className="membre__actions">
                      <SelectField label={`Rôle de ${name}`} value={m.role} options={ROLES} onChange={(e) => changeRole.mutate({ id: m.id, role: e.target.value })} />
                      <div className="row">
                        {m.statut === 'INVITE' && <Button variant="secondary" onClick={() => resend.mutate(m.id)} aria-label={`Renvoyer l’invitation à ${name}`}>Renvoyer l’invitation</Button>}
                        <Button variant="secondary" className="btn--danger-outline" onClick={() => setRemoving(m.id)} aria-label={`Retirer ${name} de l’équipe`}>Retirer</Button>
                      </div>
                    </div>
                  )}
                  {removing === m.id && (
                    <div className="confirm" role="group" aria-label={`Confirmer le retrait de ${name}`}>
                      <p><strong>Retirer {name} ?</strong> Son compte sera désactivé et il ne pourra plus se connecter. Ses propositions restent dans l’historique.</p>
                      <div className="row">
                        <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(m.id)}>Oui, retirer cette personne</Button>
                        <Button variant="secondary" onClick={() => setRemoving(null)}>Non, la garder</Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {manage && <p className="item__meta">Le compte du Représentant habilité est géré par la CAPH-CI.</p>}
      </section>

      {manage && inviting && (
        <Modal title="Inviter une personne" onClose={() => setInviting(false)}>
          <p className="muted">Elle recevra un e-mail pour choisir son mot de passe.</p>
          <Flash notice={formNotice} />
          <form id="invitation" onSubmit={submit} noValidate className="stack">
            <div className="form-grid">
              <TextField label="Prénoms" required autoComplete="off" value={form.prenoms} onChange={(e) => set('prenoms', e.target.value)} error={errors.prenoms} />
              <TextField label="Nom" required autoComplete="off" value={form.nom} onChange={(e) => set('nom', e.target.value)} error={errors.nom} />
              <TextField label="Adresse e-mail" type="email" required autoComplete="off" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
              <TextField label="Fonction" autoComplete="off" value={form.fonction} onChange={(e) => set('fonction', e.target.value)} hint="Facultatif." />
            </div>
            <SelectField label="Rôle dans l’espace membres" value={form.role} options={ROLES} onChange={(e) => set('role', e.target.value)} />
            <div className="form-actions">
              <Button type="submit" loading={invite.isPending}>{invite.isPending ? 'Envoi…' : 'Envoyer l’invitation'}</Button>
              <Button variant="secondary" onClick={() => setInviting(false)}>Annuler</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
