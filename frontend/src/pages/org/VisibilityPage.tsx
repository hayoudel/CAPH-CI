import { Globe } from 'lucide-react';
import { LienFleche } from '../../ui/LienFleche';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { FicheOph, Visibilite } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { usePageTitle } from '../../lib/usePageTitle';
import { Alert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Field';
import { errorNotice, Flash, type Notice } from '../../ui/Flash';
import { Spinner } from '../../ui/Spinner';

/** Coordonnées que l'OPH accepte de publier dans l'annuaire public (nom, ville, région et handicaps sont toujours affichés). */
export function VisibilityPage() {
  usePageTitle('Annuaire public');
  const { can } = useAuth();
  const editable = can('gestion');
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['org', 'visibility'], queryFn: () => api<Visibilite>('/member/organization/visibility') });
  const org = useQuery({ queryKey: ['org'], queryFn: () => api<FicheOph>('/member/organization') });
  const [v, setV] = useState<Visibilite | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => { if (q.data) setV(q.data); }, [q.data]);

  const save = useMutation({
    mutationFn: (body: Visibilite) => api<Visibilite>('/member/organization/visibility', { method: 'PATCH', body }),
    onSuccess: (data) => { qc.setQueryData(['org', 'visibility'], data); void qc.invalidateQueries({ queryKey: ['org'] }); setNotice({ kind: 'success', title: 'Choix enregistrés' }); },
    onError: (e) => setNotice(errorNotice(e, 'Enregistrement impossible')),
  });

  if (q.isError) return <Alert kind="error" title="Chargement impossible">{q.error.message}</Alert>;
  if (!v) return <Spinner />;
  const o = org.data;
  const submit = (e: FormEvent) => { e.preventDefault(); setNotice(null); save.mutate(v); };

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Annuaire public</h1>
        <p>L’annuaire est visible par tout le monde, sans connexion. Les organisations membres actives y figurent ; vous choisissez quelles coordonnées sont montrées.</p>
      </div>
      <Flash notice={notice} />
      <form className="panel" onSubmit={submit} noValidate aria-labelledby="choix">
        <h2 id="choix" className="stat__tete"><span className="icon-tile icon-tile--sm" aria-hidden="true"><Globe size={18} /></span>Coordonnées publiées</h2>
        <p className="muted">Le nom, le sigle, la ville, la région, la présentation et les types de handicap sont toujours affichés. Les coordonnées viennent de la page <Link to="/espace/organisation">Mon organisation</Link>.</p>
        <div className="options">
        <Checkbox label={`Montrer le téléphone${o?.telephone ? ` (${o.telephone})` : ' (non renseigné)'}`} checked={v.publierTelephone} disabled={!editable} onChange={(e) => setV({ ...v, publierTelephone: e.target.checked })} />
        <Checkbox label={`Montrer l’e-mail${o?.email ? ` (${o.email})` : ' (non renseigné)'}`} checked={v.publierEmail} disabled={!editable} onChange={(e) => setV({ ...v, publierEmail: e.target.checked })} />
        <Checkbox label={`Montrer l’adresse du siège${o?.siege ? ` (${o.siege})` : ' (non renseignée)'}`} checked={v.publierAdresse} disabled={!editable} onChange={(e) => setV({ ...v, publierAdresse: e.target.checked })} />
        </div>
        {editable ? <div className="form-actions"><Button type="submit" loading={save.isPending}>Enregistrer mes choix</Button></div>
          : <p className="item__meta">Seul le Représentant habilité peut modifier ces choix.</p>}
      </form>
      {o && <p><LienFleche to={`/annuaire/${o.id}`}>Voir la fiche de mon organisation dans l’annuaire</LienFleche></p>}
    </div>
  );
}
