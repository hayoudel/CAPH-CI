import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Lien d'action suivi d'une flèche décorative (« Voir le détail → »). */
export function LienFleche({ to, children, label }: { to: string; children: ReactNode; label?: string }) {
  return <Link to={to} className="lien-fleche" aria-label={label}>{children}<ArrowRight aria-hidden="true" size={18} /></Link>;
}
