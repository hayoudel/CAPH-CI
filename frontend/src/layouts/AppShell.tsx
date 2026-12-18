import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookUser, Briefcase, Building2, CalendarDays, CircleUser, FileText, FolderKanban, FolderOpen,
  LayoutDashboard, LogOut, Mail, Menu as MenuIcon, Newspaper, Users, Wallet, X, type LucideIcon,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useFocusOnNavigate } from '../lib/useFocusOnNavigate';
import { Button } from '../ui/Button';

import type { Droit } from '../lib/droits';

interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean; droit?: Droit; unread?: boolean }
interface NavGroup { title: string; items: NavItem[]; bottom?: boolean; /** Rubrique masquée du menu. */ masque?: boolean }

const NAV: NavGroup[] = [
  { title: 'Activités & projets', items: [
    { to: '/espace', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
    { to: '/espace/projets', label: 'Projets', icon: FolderKanban, droit: 'propositions' },
    { to: '/espace/rapports', label: 'Rapports', icon: FileText, droit: 'rapports' },
    { to: '/espace/opportunites', label: 'Opportunités', icon: Briefcase },
  ] },
  { title: 'Communauté & équipe', items: [
    { to: '/espace/equipe', label: 'Mon équipe', icon: Users, droit: 'oph' },
    { to: '/espace/organisation', label: 'Mon organisation', icon: Building2, droit: 'oph' },
    { to: '/espace/annuaire', label: 'Annuaire public', icon: BookUser, droit: 'oph' },
  ] },
  { title: 'Communication & vie de l’espace', items: [
    { to: '/espace/communications', label: 'Communications', icon: Mail, unread: true },
    { to: '/espace/actualites', label: 'Mes actualités', icon: Newspaper, droit: 'redaction' },
    { to: '/espace/evenements', label: 'Événements', icon: CalendarDays },
  ] },
  // Rubrique masquée du menu à la demande : les pages restent accessibles par leur adresse.
  { title: 'Ressources & services', masque: true, items: [
    { to: '/espace/documents', label: 'Documents', icon: FolderOpen },
    { to: '/espace/cotisations', label: 'Cotisations', icon: Wallet, droit: 'cotisations' },
  ] },
  { title: 'Compte', bottom: true, items: [
    { to: '/espace/compte', label: 'Mon compte', icon: CircleUser },
  ] },
];

/** Rubrique active déduite de la route : les sous-pages gardent leur lien parent en surbrillance. */
const estActif = (i: NavItem, path: string) => (i.end ? path === i.to : path === i.to || path.startsWith(`${i.to}/`));

export function AppShell() {
  const { user, logout, can } = useAuth();
  const unread = useQuery({
    queryKey: ['dashboard', 'unread'],
    queryFn: () => api<{ total: number }>('/member/communications/unread-count'), refetchOnWindowFocus: true,
  });
  const unreadCount = unread.data?.total ?? 0;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  useFocusOnNavigate(main);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  async function signOut() {
    await logout();
    navigate('/connexion', { replace: true });
  }

  const who = user ? `${user.prenoms} ${user.nom}` : '';
  const context = user?.roleLibelle ?? 'Membre';

  const initiales = user ? `${user.prenoms?.[0] ?? ''}${user.nom?.[0] ?? ''}`.toUpperCase() : '';
  const tous = NAV.flatMap((g) => g.items);
  const section = tous.filter((i) => estActif(i, pathname)).sort((a, b) => b.to.length - a.to.length)[0];

  return (
    <div className="shell">
      <a className="skip-link" href="#contenu">Aller au contenu</a>

      <header className="shell__header">
        <Button variant="ghost" className="menu-btn" aria-expanded={open} aria-controls="menu-principal" onClick={() => setOpen((o) => !o)}>
          {open ? <X aria-hidden="true" size={20} /> : <MenuIcon aria-hidden="true" size={20} />}<span>{open ? 'Fermer' : 'Menu'}</span>
        </Button>
        <Link to="/espace" className="shell__marque"><strong>CAPH-CI</strong> <span>Espace membres</span></Link>
        <div className="shell__compte" role="region" aria-label="Mon compte">
          <span className="avatar avatar--vert" aria-hidden="true">{initiales}</span>
          <span className="shell__qui"><strong>{who}</strong><span>{context}</span></span>
          <Button variant="secondary" className="btn--sm" onClick={signOut}>
            <span className="shell__deco-texte">Se déconnecter</span><LogOut aria-hidden="true" size={18} />
          </Button>
        </div>
      </header>
      {open && <button type="button" className="shell__scrim" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}

      <div id="menu-principal" className="shell__side" data-open={open}>
        <div className="shell__brand">
          <img src="/logo.png" alt="" width="44" height="37" />
          <span>Espace membres</span>
        </div>
        <nav aria-label="Navigation principale" className="side-nav">
          {NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.droit || can(i.droit)) }))
            .filter((g) => !g.masque && g.items.length > 0)
            .map((g, n) => (
              <div key={g.title} className={`side-nav__group${g.bottom ? ' side-nav__group--bottom' : ''}`}>
                <p className="side-nav__title" id={`nav-rubrique-${n}`}>{g.title}</p>
                <ul className="nav" aria-labelledby={`nav-rubrique-${n}`}>
                  {g.items.map((i) => {
                    const Icon = i.icon;
                    const actif = estActif(i, pathname);
                    return (
                      <li key={i.to}>
                        <Link to={i.to} className={actif ? 'is-active' : undefined} aria-current={pathname === i.to ? 'page' : undefined}>
                          <Icon className="nav__icon" aria-hidden="true" focusable="false" size={20} strokeWidth={1.75} />
                          <span>{i.label}</span>
                          {i.unread && unreadCount > 0 && (
                            <>
                              <span className="nav__badge" aria-hidden="true">{unreadCount > 99 ? '99+' : unreadCount}</span>
                              <span className="sr-only">, {unreadCount} non {unreadCount > 1 ? 'lues' : 'lue'}</span>
                            </>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </nav>
      </div>

      <main id="contenu" ref={main} tabIndex={-1} className="shell__main">
        <div className="shell__content">
          {section && pathname !== '/espace' && (
            <nav aria-label="Fil d’Ariane" className="ariane">
              <ol>
                <li><Link to="/espace">Espace membres</Link></li>
                {pathname === section.to
                  ? <li aria-current="page">{section.label}</li>
                  : <><li><Link to={section.to}>{section.label}</Link></li><li aria-current="page">Détail</li></>}
              </ol>
            </nav>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
