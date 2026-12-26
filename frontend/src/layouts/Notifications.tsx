import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Mail } from 'lucide-react';
import { api } from '../api/client';
import type { Communication, Paginated } from '../api/types';

const depuis = (v: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (m < 60) return `il y a ${m} min`;
  if (m < 1440) return `il y a ${Math.round(m / 60)} h`;
  return `il y a ${Math.round(m / 1440)} j`;
};

/** Cloche de notifications : mêmes principes que le back-office (pastille de décompte, liste déroulante). */
export function Notifications({ total }: { total: number }) {
  const [ouvert, setOuvert] = useState(false);
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const liste = useQuery({
    queryKey: ['communications', 'cloche', total],
    queryFn: () => api<Paginated<Communication>>('/member/communications', { query: { nonLues: true, page: 1, limit: 5 } }),
    enabled: ouvert,
  });

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: MouseEvent) => { if (!zone.current?.contains(e.target as Node)) setOuvert(false); };
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOuvert(false); bouton.current?.focus(); } };
    document.addEventListener('mousedown', dehors);
    document.addEventListener('keydown', touche);
    return () => { document.removeEventListener('mousedown', dehors); document.removeEventListener('keydown', touche); };
  }, [ouvert]);

  const aller = (lien: string) => { setOuvert(false); navigate(lien); };
  const items = liste.data?.items ?? [];

  return (
    <div ref={zone} className="cloche">
      <button ref={bouton} type="button" className="cloche__btn" aria-haspopup="dialog" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}
        aria-label={total ? `Notifications : ${total} non lue${total > 1 ? 's' : ''}` : 'Notifications : rien de non lu'}>
        <Bell size={20} aria-hidden="true" />
        {total > 0 && <span className="cloche__badge" aria-hidden="true">{total > 99 ? '99+' : total}</span>}
      </button>
      {ouvert && (
        <div role="dialog" aria-label="Notifications" className="cloche__panneau">
          <div className="cloche__tete"><strong>Notifications</strong>{total > 0 && <span className="muted">{total} non lue{total > 1 ? 's' : ''}</span>}</div>
          {liste.isPending ? <p className="cloche__vide">Chargement…</p> : items.length === 0 ? (
            <p className="cloche__vide"><CheckCheck size={18} aria-hidden="true" /> Aucune nouvelle notification pour le moment.</p>
          ) : (
            <ul className="cloche__liste">
              {items.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => aller(`/espace/communications/${c.id}`)}>
                    <span className="cloche__icone"><Mail size={16} aria-hidden="true" /></span>
                    <span className="cloche__texte"><small>Communication</small><strong>{c.titre}</strong></span>
                    <span className="cloche__date">{depuis(c.publieeLe)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="cloche__pied"><Link to="/espace/communications" onClick={() => setOuvert(false)}>Voir toutes les communications</Link></div>
        </div>
      )}
    </div>
  );
}
