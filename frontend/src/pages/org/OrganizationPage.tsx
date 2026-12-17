import { Building2, Check, MapPin } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../api/client';
import type { FicheOph } from '../../api/types';
import { formatDate, STATUTS_ADHERENT } from '../../lib/format';
import { usePageTitle } from '../../lib/usePageTitle';
import { useOptions } from '../../lib/useReferences';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { CoverEditor } from '../../ui/CoverEditor';
import { CheckGroup, TextAreaField, TextField } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Spinner } from '../../ui/Spinner';

const PHONE = /^[+0-9 ().-]{6,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Form {
  sigle: string; ville: string; siege: string; telephone: string; email: string; domaineZoneIntervention: string; description: string;
  representantNom: string; representantFonction: string; representantTelephone: string; representantEmail: string; typeHandicapIds: string[];
}
const toForm = (o: FicheOph): Form => ({
  sigle: o.sigle ?? '', ville: o.ville ?? '', siege: o.siege ?? '', telephone: o.telephone ?? '', email: o.email ?? '',
  domaineZoneIntervention: o.domaineZoneIntervention ?? '', description: o.description ?? '',
  representantNom: o.representantNom ?? '', representantFonction: o.representantFonction ?? '',
  representantTelephone: o.representantTelephone ?? '', representantEmail: o.representantEmail ?? '',
  typeHandicapIds: o.typesHandicap.map((t) => String(t.typeHandicap.id)),
});

export function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {};
  for (const k of ['telephone', 'representantTelephone'] as const) if (f[k] && !PHONE.test(f[k])) e[k] = 'Numéro invalide. Exemple : +225 07 00 00 00 00';
  for (const k of ['email', 'representantEmail'] as const) if (f[k] && !EMAIL.test(f[k])) e[k] = 'Adresse e-mail invalide. Exemple : contact@association.ci';
  return e;
}

export function OrganizationPage() {
  usePageTitle('Mon organisation');
  const qc = useQueryClient();
  const org = useQuery({ queryKey: ['org'], queryFn: () => api<FicheOph>('/member/organization') });
  const handicaps = useOptions('TYPE_HANDICAP');
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => { if (org.data) setForm(toForm(org.data)); }, [org.data]);

  const enregistrer = (body: object) => api<FicheOph>('/member/organization', { method: 'PATCH', body });
  const save = useMutation({
    mutationFn: (f: Form) => enregistrer({ ...f, typeHandicapIds: f.typeHandicapIds.map(Number) }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['org'] });
      setNotice({ kind: 'success', title: 'Modifications enregistrées', text: 'Le profil de votre organisation est à jour.' });
    },
    onError: (e) => {
      if (e instanceof ApiError) setErrors(Object.fromEntries(e.fieldErrors.map((f) => [f.field, f.message])));
      setNotice(errorNotice(e, 'Enregistrement impossible'));
    },
  });

  if (org.isError) return <Alert kind="error" title="Chargement impossible">{org.error.message}</Alert>;
  if (!org.data || !form) return <Spinner />;
  const o = org.data;
  const editable = o.peutModifier;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  function submit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const next = validate(form!);
    setErrors(next);
    if (Object.keys(next).length) {
      setNotice({ kind: 'error', title: 'Le formulaire contient des erreurs', text: 'Corrigez les champs signalés puis enregistrez de nouveau.' });
      return;
    }
    save.mutate(form!);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Mon organisation</h1>
        <p>{editable ? 'Mettez à jour les informations de votre organisation.' : 'Informations de votre organisation. Seul le Représentant habilité peut les modifier.'}</p>
      </div>

      <section className="panel" aria-labelledby="ident">
        <div className="carte__haut">
          <h2 id="ident" className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><Building2 size={18} /></span>Identité</h2>
          <p className="tags" style={{ margin: 0 }}>
            <span className={o.statut === 'ACTIF' ? 'badge badge--green' : 'badge badge--orange'}>{o.statut === 'ACTIF' && <Check aria-hidden="true" size={14} />}{STATUTS_ADHERENT[o.statut] ?? o.statut}</span>
            {o.membreHonoraire && <> <span className="badge badge--grey">Membre honoraire</span></>}
          </p>
        </div>
        <dl className="fiche">
          <div><dt>Dénomination</dt><dd>{o.denomination ?? '—'}</dd></div>
          <div><dt>N° d’adhérent</dt><dd>{o.numeroAdherent}</dd></div>
          <div><dt>N° de récépissé</dt><dd>{o.numeroRecepisse ?? 'Non renseigné'}</dd></div>
          <div><dt>Délégations</dt><dd>{o.delegationsOph.map((d) => d.nom).join(', ') || 'Aucune'}</dd></div>
          <div><dt>Région</dt><dd>{o.region?.libelle ?? 'Non renseignée'}</dd></div>
          <div><dt>Membre depuis le</dt><dd>{formatDate(o.dateAdhesion)}</dd></div>
          <div><dt>Comptes de l’équipe</dt><dd>{o.nombreComptes}</dd></div>
        </dl>
        <p className="item__meta" style={{ margin: 0 }}>
          La dénomination, le numéro d’adhérent, le récépissé et les délégations sont gérés par la CAPH-CI. Pour les corriger, contactez-nous.
        </p>
      </section>

      <CoverEditor title="Logo" url={o.logoUrl} alt={`Logo de ${o.denomination ?? 'l’organisation'}`} editable={editable}
        onChange={async (logoUrl) => { await enregistrer({ logoUrl }); await qc.invalidateQueries({ queryKey: ['org'] }); }} />

      <form onSubmit={submit} noValidate className="panel" aria-labelledby="coord">
        <h2 id="coord" className="stat__tete" style={{ marginBottom: 'var(--space-4)' }}><span className="icon-tile icon-tile--sm" aria-hidden="true"><MapPin size={18} /></span>Coordonnées et activités</h2>
        <Flash notice={notice} />
        <div className="form-grid">
          <TextField label="Sigle" value={form.sigle} disabled={!editable} maxLength={40} onChange={(e) => set('sigle', e.target.value)} error={errors.sigle} />
          <TextField label="Ville" value={form.ville} disabled={!editable} onChange={(e) => set('ville', e.target.value)} error={errors.ville} />
          <TextField label="Adresse du siège" value={form.siege} disabled={!editable} autoComplete="street-address" onChange={(e) => set('siege', e.target.value)} error={errors.siege} />
          <TextField label="Domaine et zone d’intervention" value={form.domaineZoneIntervention} disabled={!editable} onChange={(e) => set('domaineZoneIntervention', e.target.value)}
            hint="Exemple : Éducation inclusive — District d’Abidjan" error={errors.domaineZoneIntervention} />
          <TextField label="Téléphone" type="tel" inputMode="tel" value={form.telephone} disabled={!editable} onChange={(e) => set('telephone', e.target.value)} error={errors.telephone} />
          <TextField label="Adresse e-mail de l’organisation" type="email" value={form.email} disabled={!editable} onChange={(e) => set('email', e.target.value)} error={errors.email} />
        </div>
        <TextAreaField label="Présentation de l’organisation" rows={5} value={form.description} disabled={!editable} onChange={(e) => set('description', e.target.value)} error={errors.description}
          hint="Affichée sur la fiche de l’organisation dans l’annuaire." />
        <CheckGroup legend="Types de handicap concernés" items={handicaps.map((h) => ({ id: h.value, label: h.label }))} selected={form.typeHandicapIds}
          onChange={(v) => set('typeHandicapIds', v)} disabled={!editable} />
        <h3 className="fiche__soustitre sous-section">Représentant légal</h3>
        <div className="form-grid">
          <TextField label="Nom et prénoms" value={form.representantNom} disabled={!editable} onChange={(e) => set('representantNom', e.target.value)} error={errors.representantNom} />
          <TextField label="Fonction" value={form.representantFonction} disabled={!editable} onChange={(e) => set('representantFonction', e.target.value)} error={errors.representantFonction} />
          <TextField label="Téléphone" type="tel" value={form.representantTelephone} disabled={!editable} onChange={(e) => set('representantTelephone', e.target.value)} error={errors.representantTelephone} />
          <TextField label="E-mail" type="email" value={form.representantEmail} disabled={!editable} onChange={(e) => set('representantEmail', e.target.value)} error={errors.representantEmail} />
        </div>
        {editable && (
          <div className="form-actions">
            <Button type="submit" loading={save.isPending}>{save.isPending ? 'Enregistrement…' : 'Enregistrer les modifications'}</Button>
            <Button variant="secondary" onClick={() => { setForm(toForm(o)); setErrors({}); setNotice(null); }}>Annuler les changements</Button>
          </div>
        )}
      </form>
    </div>
  );
}
