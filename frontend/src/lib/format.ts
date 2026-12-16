const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const dateTime = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const formatDate = (v?: string | Date | null) => (v ? date.format(new Date(v)) : '');
export const formatDateTime = (v?: string | Date | null) => (v ? dateTime.format(new Date(v)) : '');
/** « Mardi 3 novembre » : pour les événements. */
export const formatDay = (v: string | Date) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(v));

export const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} octets` : bytes < 1_048_576 ? `${Math.round(bytes / 1024)} Ko` : `${(bytes / 1_048_576).toFixed(1).replace('.', ',')} Mo`;
export const formatXof = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} F CFA`;

/** Validation par la CAPH-CI d'un contenu proposé par l'OPH. */
export const STATUTS_VALIDATION: Record<string, string> = {
  BROUILLON: 'Brouillon', EN_ATTENTE: 'En attente de validation', VALIDEE: 'Validée et publiée', REFUSEE: 'Refusée',
};
/** Couleur du badge : vert = publié, orange = refus (à corriger), gris = brouillon ou en attente. */
export const badgeValidation = (s: string) =>
  s === 'VALIDEE' ? 'badge badge--green' : s === 'REFUSEE' ? 'badge badge--orange' : 'badge badge--grey';
export const modifiable = (s: string) => s === 'BROUILLON' || s === 'REFUSEE';
/** Une publication validée peut être modifiée : elle est retirée du site jusqu'à la validation de la nouvelle version. */
export const republiable = (s: string) => s === 'VALIDEE';
/** Une proposition en cours d'examen reste modifiable : la CAPH-CI voit la version à jour. */
export const enExamen = (s: string) => s === 'EN_ATTENTE';

export const TYPES_RAPPORT: Record<string, string> = { ACTIVITE: 'Rapport d’activité', FINANCIER: 'Rapport financier' };
export const STATUTS_RAPPORT: Record<string, string> = { SOUMIS: 'Transmis', EN_LECTURE: 'En lecture', VALIDE: 'Validé', A_COMPLETER: 'À compléter' };
export const badgeRapport = (s: string) => (s === 'VALIDE' ? 'badge badge--green' : s === 'A_COMPLETER' ? 'badge badge--orange' : 'badge badge--grey');

export const STATUTS_PROJET: Record<string, string> = { EN_PREPARATION: 'En préparation', EN_COURS: 'En cours', TERMINE: 'Terminé', SUSPENDU: 'Suspendu' };
export const STATUTS_COTISATION: Record<string, string> = { EN_ATTENTE: 'En attente de paiement', PAYEE: 'Payée', ANNULEE: 'Annulée' };
export const STATUTS_ADHERENT: Record<string, string> = { ACTIF: 'Active', SUSPENDU: 'Suspendue', RADIE: 'Radiée' };
export const VISIBILITES: Record<string, string> = { PUBLIC: 'Site public et membres', MEMBRES: 'Membres uniquement', INTERNE: 'Interne' };

/** Date ISO → valeur d'un champ « date » ou « datetime-local » (heure locale). */
export const toDateInput = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : '');
export const toLocalInput = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
