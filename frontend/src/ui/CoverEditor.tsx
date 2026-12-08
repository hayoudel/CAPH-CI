import { useState, type ChangeEvent } from 'react';
import { api } from '../api/client';
import { Button } from './Button';
import { checkFile } from './Attachments';
import { errorNotice, Flash, type Notice } from './Flash';

const IMAGE_OK = /\.(jpe?g|png|webp)$/i;
/** Une image de couverture est un JPG, PNG ou WebP de 10 Mo maximum. */
export function checkCover(f: { size: number; name: string }): string | null {
  if (!IMAGE_OK.test(f.name)) return 'L’image doit être au format JPG, PNG ou WebP.';
  return checkFile({ name: f.name, size: f.size, type: '' });
}

export interface FichierEnregistre { url: string; nomFichier: string; mimeType: string; taille: number }

/** Dépose un fichier (POST /member/uploads) : `prive` pour un document ou un rapport, public pour une image affichée sur le site. */
export function deposerFichier(f: File, prive: boolean) {
  const body = new FormData();
  body.append('fichier', f);
  return api<FichierEnregistre>('/member/uploads', { method: 'POST', body, query: { prive } });
}

/** Image publique (couverture, logo) : l'afficher, la remplacer ou la retirer. `onChange` reçoit la nouvelle adresse (ou null). */
export function CoverEditor({ url, alt, editable, onChange, title = 'Image de couverture' }: {
  url: string | null; alt: string; editable: boolean; onChange: (url: string | null) => Promise<unknown>; title?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  async function change(ev: ChangeEvent<HTMLInputElement>) {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    const problem = checkCover(f);
    if (problem) { setNotice({ kind: 'error', title: 'Image refusée', text: problem }); return; }
    setBusy(true); setNotice(null);
    try { const r = await deposerFichier(f, false); await onChange(r.url); } catch (e) { setNotice(errorNotice(e, 'Envoi impossible')); } finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setNotice(null);
    try { await onChange(null); } catch (e) { setNotice(errorNotice(e, 'Suppression impossible')); } finally { setBusy(false); }
  }
  if (!url && !editable) return null;
  return (
    <section className="panel" aria-labelledby="cover-h">
      <h2 id="cover-h" className="panel__title">{title}</h2>
      <Flash notice={notice} />
      {url ? <img className="cover cover--small" src={url} alt={alt} /> : <p className="empty">Aucune image.</p>}
      {editable && (
        <div style={{ marginTop: 'var(--space-3)' }}>
          <label htmlFor="cover-input" className="field__label">{url ? 'Remplacer l’image' : 'Ajouter une image'}</label>
          <input id="cover-input" type="file" className="file-input" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => void change(e)} />
          {url && <p><Button variant="secondary" loading={busy} onClick={() => void remove()}>Retirer l’image</Button></p>}
        </div>
      )}
    </section>
  );
}
