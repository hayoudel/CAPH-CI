import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../../api/client';
import type { MonCompte } from '../../api/types';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { PasswordField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Spinner } from '../../ui/Spinner';
import { PASSWORD_RULES } from '../SetPasswordPage';

/** Profil personnel et changement de mot de passe. */
export function AccountPage() {
  usePageTitle('Mon compte');
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['account'], queryFn: () => api<MonCompte>('/member/account') });
  const [f, setF] = useState({ prenoms: '', nom: '', telephone: '', fonction: '' });
  const [notice, setNotice] = useState<Notice | null>(null);
  const [mdp, setMdp] = useState({ actuel: '', nouveau: '', confirmation: '' });
  const [mdpErrors, setMdpErrors] = useState<Record<string, string>>({});
  const [mdpNotice, setMdpNotice] = useState<Notice | null>(null);
  useEffect(() => { if (q.data) setF({ prenoms: q.data.prenoms, nom: q.data.nom, telephone: q.data.telephone ?? '', fonction: q.data.fonction ?? '' }); }, [q.data]);

  const save = useMutation({
    mutationFn: () => api<MonCompte>('/member/account', { method: 'PATCH', body: { ...f, prenoms: f.prenoms.trim(), nom: f.nom.trim() } }),
    onSuccess: (d) => { qc.setQueryData(['account'], d); setNotice({ kind: 'success', title: 'Profil enregistré' }); },
    onError: (e) => setNotice(errorNotice(e, 'Enregistrement impossible')),
  });
  const changer = useMutation({
    mutationFn: () => api('/auth/change-password', { method: 'POST', body: { motDePasseActuel: mdp.actuel, nouveauMotDePasse: mdp.nouveau } }),
    onSuccess: () => { setMdp({ actuel: '', nouveau: '', confirmation: '' }); setMdpNotice({ kind: 'success', title: 'Mot de passe modifié' }); },
    onError: (e) => setMdpNotice(errorNotice(e, 'Modification impossible')),
  });

  if (q.isError) return <Alert kind="error" title="Chargement impossible">{q.error.message}</Alert>;
  if (!q.data) return <Spinner />;
  const c = q.data;

  function submitMdp(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!mdp.actuel) next.actuel = 'Saisissez votre mot de passe actuel.';
    if (PASSWORD_RULES.some((r) => !r.test(mdp.nouveau))) next.nouveau = 'Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre.';
    if (mdp.confirmation !== mdp.nouveau) next.confirmation = 'Les deux mots de passe ne sont pas identiques.';
    setMdpErrors(next); setMdpNotice(null);
    if (!Object.keys(next).length) changer.mutate();
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Mon compte</h1>
        <p>{c.roleLibelle}{c.adherent && <> · <strong className="org-name">{c.adherent.denomination ?? `${c.adherent.prenoms ?? ''} ${c.adherent.nom ?? ''}`}</strong></>}</p>
      </div>
      <form className="panel" onSubmit={(e) => { e.preventDefault(); setNotice(null); save.mutate(); }} noValidate aria-labelledby="profil">
        <h2 id="profil" className="panel__title">Mon profil</h2>
        <Flash notice={notice} />
        <div className="form-grid">
          <TextField label="Prénoms" required value={f.prenoms} onChange={(e) => setF({ ...f, prenoms: e.target.value })} />
          <TextField label="Nom" required value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
          <TextField label="Téléphone" type="tel" value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} />
          <TextField label="Fonction" value={f.fonction} onChange={(e) => setF({ ...f, fonction: e.target.value })} />
          <TextField label="Adresse e-mail" value={c.email} readOnly hint="Pour la changer, contactez la CAPH-CI." />
        </div>
        <div className="form-actions"><Button type="submit" loading={save.isPending}>Enregistrer</Button></div>
      </form>
      <form className="panel" onSubmit={submitMdp} noValidate aria-labelledby="mdp">
        <h2 id="mdp" className="panel__title">Changer mon mot de passe</h2>
        <Flash notice={mdpNotice} />
        <PasswordField label="Mot de passe actuel" autoComplete="current-password" value={mdp.actuel} error={mdpErrors.actuel} onChange={(e) => setMdp({ ...mdp, actuel: e.target.value })} />
        <PasswordField label="Nouveau mot de passe" autoComplete="new-password" value={mdp.nouveau} error={mdpErrors.nouveau} onChange={(e) => setMdp({ ...mdp, nouveau: e.target.value })}
          hint="Au moins 10 caractères, dont une majuscule, une minuscule et un chiffre." />
        <PasswordField label="Confirmer le nouveau mot de passe" autoComplete="new-password" value={mdp.confirmation} error={mdpErrors.confirmation} onChange={(e) => setMdp({ ...mdp, confirmation: e.target.value })} />
        <div className="form-actions"><Button type="submit" loading={changer.isPending}>Changer le mot de passe</Button></div>
      </form>
    </div>
  );
}
