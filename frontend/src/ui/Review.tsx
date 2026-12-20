import { Check } from 'lucide-react';
import type { StatutValidation } from '../api/types';
import { badgeValidation, STATUTS_VALIDATION } from '../lib/format';
import { Alert } from './Alert';

/** Où en est la validation d'une proposition de l'OPH par la CAPH-CI. */
export function ValidationBadge({ statut }: { statut: StatutValidation }) {
  return <span className={badgeValidation(statut)}>{statut === 'VALIDEE' && <Check aria-hidden="true" size={14} />}{STATUTS_VALIDATION[statut] ?? statut}</span>;
}

/** Message d'état affiché sur la page d'une proposition. */
export function ValidationAlert({ statut, motif, what }: { statut: StatutValidation; motif: string | null; what: string }) {
  if (statut === 'BROUILLON') return <Alert kind="info" title="Brouillon">Rien n’a encore été envoyé à la CAPH-CI. Soumettez {what} quand le contenu est prêt.</Alert>;
  if (statut === 'EN_ATTENTE') return <Alert kind="info" title="En attente de validation">La CAPH-CI examine votre proposition. Elle ne peut plus être modifiée pendant l’examen.</Alert>;
  if (statut === 'REFUSEE') return <Alert kind="error" title="Proposition refusée">{motif ?? 'La CAPH-CI n’a pas retenu cette proposition.'} Vous pouvez la corriger puis la soumettre de nouveau.</Alert>;
  return (
    <Alert kind="success" title="Validée et publiée">
      La CAPH-CI a validé votre proposition : elle est publiée. Vous pouvez encore la modifier : elle sera alors retirée du site,
      puis publiée de nouveau dès que la CAPH-CI aura validé la nouvelle version.
    </Alert>
  );
}

export const OPTIONS_VALIDATION = Object.entries(STATUTS_VALIDATION).map(([value, label]) => ({ value, label }));
