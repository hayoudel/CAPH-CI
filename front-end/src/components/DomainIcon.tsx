import {
  Accessibility, Award, BookOpen, Briefcase, Building2, ChartLine, ClipboardCheck, Cpu, Ear, Eye, FileText, Globe, GraduationCap,
  HandHeart, Handshake, HeartPulse, Home, Laptop, Lightbulb, Megaphone, MessagesSquare, Monitor, Network, PiggyBank, Presentation,
  Scale, School, Search, ShieldCheck, Sprout, Stethoscope, Target, Users, UsersRound, Wrench, type LucideIcon,
} from 'lucide-react';

/**
 * Icônes choisies dans le back-office (sélecteur d'icônes des domaines et des services du cabinet).
 * Même liste de clés que `frontend backoffice/src/components/IconPicker.tsx`.
 */
const ICONES: Record<string, LucideIcon> = {
  scale: Scale, briefcase: Briefcase, 'graduation-cap': GraduationCap, 'heart-pulse': HeartPulse, accessibility: Accessibility,
  laptop: Laptop, 'hand-heart': HandHeart, users: Users, 'users-round': UsersRound, handshake: Handshake, megaphone: Megaphone,
  'messages-square': MessagesSquare, presentation: Presentation, 'book-open': BookOpen, school: School, stethoscope: Stethoscope,
  ear: Ear, eye: Eye, 'shield-check': ShieldCheck, 'clipboard-check': ClipboardCheck, 'chart-line': ChartLine, target: Target,
  lightbulb: Lightbulb, search: Search, 'piggy-bank': PiggyBank, 'building-2': Building2, home: Home, network: Network, globe: Globe,
  monitor: Monitor, cpu: Cpu, wrench: Wrench, sprout: Sprout, award: Award, 'file-text': FileText,
};

/** Affiche l'icône d'un domaine / service : nom d'icône (API) ou emoji (anciennes données). */
export default function DomainIcon({ icon, className = 'w-6 h-6' }: { icon?: string | null; className?: string }) {
  const Icone = icon ? ICONES[icon] : undefined;
  if (Icone) return <Icone className={className} aria-hidden="true" />;
  return <span aria-hidden="true">{icon || '•'}</span>;
}
