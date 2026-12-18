import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { api } from '../../api';
import type { SuiviDossier } from '../../types';
import { AUTRES_PIECES, PIECES_MAX } from '../../lib/adhesion';
import { Alert } from '../../ui/Alert';
import { ACCEPT, checkFile } from '../../ui/Attachments';
import { TextAreaField } from '../../ui/Field';

/** Clé des fichiers d'un ancien dossier, sans liste de pièces cochées. */
const GENERIQUE = 'Complément';

type Props = {
  numeroDossier: string;
  email: string;
  /** Pièces cochées par la CAPH-CI (vide pour les anciens dossiers). */
  complementPieces: string[];
  /** Message de la CAPH-CI accompagnant la demande. */
  complementDemande: string | null;
  /** Nombre de pièces déjà déposées dans le dossier (limite de PIECES_MAX au total). */
  piecesDeposees: number;
  onSuccess: () => void;
};

/**
 * Réponse du demandeur à une demande de complément.
 * Chaque pièce cochée par la CAPH-CI (sauf « Autres pièces ») doit être jointe ; le message est facultatif.
 */
export function ComplementForm({ numeroDossier, email, complementPieces, complementDemande, piecesDeposees, onSuccess }: Props) {
  const id = useId();
  const obligatoires = complementPieces.filter((p) => p !== AUTRES_PIECES);
  const autresDemandees = complementPieces.includes(AUTRES_PIECES);
  // Ancien dossier : un seul champ générique, obligatoire.
  const champs = complementPieces.length ? obligatoires : [GENERIQUE];

  const [fichiers, setFichiers] = useState<Record<string, File[]>>({});
  const [fichiersAutres, setFichiersAutres] = useState<File[]>([]);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const envoi = useRef(false);
  const erreurRef = useRef<HTMLParagraphElement>(null);
  const [tentative, setTentative] = useState(0);
  // Message d'erreur amené à l'écran et focalisé après chaque envoi refusé.
  useEffect(() => {
    if (tentative && erreurRef.current) { erreurRef.current.scrollIntoView({ block: 'center' }); erreurRef.current.focus(); }
  }, [tentative]);
  const restantes = Math.max(0, PIECES_MAX - piecesDeposees);

  const complement = useMutation<SuiviDossier, Error, { liste: File[]; types: string[] }>({
    mutationFn: ({ liste, types }) =>
      api.submitMembershipComplement({ numeroDossier, email, message: message.trim(), fichiers: liste, typesPieces: types }),
    onSuccess: () => {
      setFichiers({});
      setFichiersAutres([]);
      setMessage('');
      setErreur(null);
      onSuccess();
    },
    onSettled: () => { envoi.current = false; },
  });

  function envoyer(e: FormEvent) {
    e.preventDefault();
    if (envoi.current) return;
    setTentative((t) => t + 1);
    for (const piece of champs) {
      if (!(fichiers[piece] ?? []).length) {
        setErreur(piece === GENERIQUE ? 'Joignez les documents demandés.' : `Joignez le document demandé : ${piece}.`);
        return;
      }
    }
    // Ordre des types identique à l'ordre des fichiers envoyés.
    const tous: { type: string; file: File }[] = [];
    for (const piece of champs) for (const file of fichiers[piece] ?? []) tous.push({ type: piece, file });
    for (const file of fichiersAutres) tous.push({ type: 'Autres pièces', file });

    const probleme = tous.map((x) => checkFile(x.file)).find(Boolean);
    if (probleme) { setErreur(probleme); return; }
    if (!tous.length) { setErreur('Joignez les documents demandés.'); return; }
    if (tous.length > restantes) {
      setErreur(restantes === 0
        ? `Votre dossier contient déjà ${PIECES_MAX} pièces, le maximum autorisé. Contactez la CAPH-CI.`
        : `Vous pouvez encore joindre ${restantes} fichier${restantes > 1 ? 's' : ''} au maximum (${PIECES_MAX} pièces par dossier). Retirez-en ${tous.length - restantes}.`);
      return;
    }
    setErreur(null);
    envoi.current = true;
    complement.mutate({ liste: tous.map((x) => x.file), types: tous.map((x) => x.type) });
  }

  const ajouter = (piece: string, liste: FileList | null) => {
    const nouveaux = Array.from(liste ?? []);
    if (!nouveaux.length) return;
    setErreur(null);
    if (piece === AUTRES_PIECES) setFichiersAutres((p) => [...p, ...nouveaux]);
    else setFichiers((p) => ({ ...p, [piece]: [...(p[piece] ?? []), ...nouveaux] }));
  };
  const retirer = (piece: string, index: number) => {
    if (piece === AUTRES_PIECES) setFichiersAutres((p) => p.filter((_, i) => i !== index));
    else setFichiers((p) => ({ ...p, [piece]: (p[piece] ?? []).filter((_, i) => i !== index) }));
  };

  const champFichier = (piece: string, n: number, requis: boolean) => {
    const inputId = `${id}-piece-${n}`;
    const liste = piece === AUTRES_PIECES ? fichiersAutres : (fichiers[piece] ?? []);
    const libelle = piece === GENERIQUE ? 'Pièces à joindre' : piece === AUTRES_PIECES ? 'Autres pièces' : piece;
    return (
      <div key={piece}>
        <label className="mb-2 block text-sm font-medium text-gray-800" htmlFor={inputId}>
          {libelle}{' '}
          {requis
            ? <span className="text-red-600" aria-hidden="true">*</span>
            : <span className="font-normal text-gray-500">(facultatif)</span>}
          {requis && <span className="sr-only">(obligatoire)</span>}
        </label>
        <input
          id={inputId}
          className="block w-full rounded-lg border border-gray-300 bg-gray-50 text-sm text-gray-600 file:mr-3 file:border-0 file:bg-orange-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-orange-700"
          type="file"
          multiple
          accept={ACCEPT}
          onChange={(e) => { ajouter(piece, e.target.files); e.target.value = ''; }}
        />
        {liste.length > 0 && (
          <ul className="mt-2 space-y-2" aria-label={`Fichiers choisis pour ${libelle}`}>
            {liste.map((fichier, index) => (
              <li key={`${fichier.name}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2">
                <span className="min-w-0 truncate text-xs text-gray-700">{fichier.name}</span>
                <button
                  type="button"
                  className="shrink-0 text-xs font-semibold text-red-600"
                  aria-label={`Retirer ${fichier.name}`}
                  onClick={() => retirer(piece, index)}
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <section className="overflow-hidden rounded-xl border border-orange-200" aria-labelledby={`${id}-titre`}>
      <div className="border-b border-orange-100 bg-orange-50 px-4 py-3">
        <h2 id={`${id}-titre`} className="text-base font-bold text-gray-900">Complément demandé</h2>
        <p className="mt-1 text-sm text-gray-700">La CAPH-CI a besoin d’informations ou de documents supplémentaires.</p>
      </div>

      <form className="space-y-4 p-4" onSubmit={envoyer} noValidate aria-labelledby={`${id}-titre`}>
        {complementPieces.length > 0 && (
          <div className="rounded-lg bg-orange-50 p-3 text-sm text-gray-800">
            <p className="font-semibold">Documents demandés :</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {complementPieces.map((p) => (
                <li key={p}>{p === AUTRES_PIECES ? <>Autres pièces <span className="text-gray-500">(facultatif)</span></> : <>{p} <span className="text-red-600" aria-hidden="true">*</span></>}</li>
              ))}
            </ul>
          </div>
        )}

        {complementDemande && (
          <div className="rounded-lg bg-orange-50 p-3 text-sm text-gray-800">
            <span className="font-semibold">Précision : </span>{complementDemande}
          </div>
        )}

        {erreur && (
          <p ref={erreurRef} tabIndex={-1} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 outline-none" role="alert">{erreur}</p>
        )}
        {complement.isError && (
          <Alert kind="error" title="Envoi impossible">{complement.error.message}</Alert>
        )}

        {champs.map((piece, n) => champFichier(piece, n, true))}
        {autresDemandees && champFichier(AUTRES_PIECES, champs.length, false)}

        <p className="text-xs text-gray-500">
          Formats acceptés : PDF, Word ou image. {restantes} pièce{restantes > 1 ? 's' : ''} encore possible{restantes > 1 ? 's' : ''} dans ce dossier.
        </p>

        <TextAreaField
          label="Message (facultatif)"
          rows={3}
          value={message}
          placeholder="Ajoutez une précision si nécessaire..."
          onChange={(e) => setMessage(e.target.value)}
        />

        <div className="flex justify-end border-t border-gray-100 pt-3">
          <button
            type="submit"
            disabled={complement.isPending}
            aria-busy={complement.isPending || undefined}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F56600] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#DD5900] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {complement.isPending ? 'Envoi en cours…' : 'Envoyer le complément'}
          </button>
        </div>
      </form>
    </section>
  );
}
