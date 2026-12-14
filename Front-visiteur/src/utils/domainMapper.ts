
import {
  Scale,
  BriefcaseBusiness,
  GraduationCap,
  HeartPulse,
  Accessibility,
  MonitorSmartphone,
  HandHeart,
  UsersRound,
} from 'lucide-react';

import type { ApiDomain, Domain } from '../types';

const domainConfig: Record<
  string,
  { id: string; icon: Domain['icon'] }
> = {
  'droits-inclusion': {
    id: 'droits',
    icon: Scale,
  },
  'emploi-entrepreneuriat': {
    id: 'emploi',
    icon: BriefcaseBusiness,
  },
  'education-formation': {
    id: 'education',
    icon: GraduationCap,
  },
  'sante-protection-sociale': {
    id: 'sante',
    icon: HeartPulse,
  },
  accessibilite: {
    id: 'accessibilite',
    icon: Accessibility,
  },
  'numerique-innovation': {
    id: 'numerique',
    icon: MonitorSmartphone,
  },
  'paix-cohesion-sociale': {
    id: 'paix',
    icon: HandHeart,
  },
  'developpement-inclusif': {
    id: 'developpement',
    icon: UsersRound,
  },
};

export const mapDomain = (item: ApiDomain): Domain => {
  const config = domainConfig[item.slug];

  return {
    id: config?.id ?? item.slug,
    slug: item.slug,
    icon: config?.icon ?? Scale,
    title: item.titre,
    description: item.resume ?? '',
    color: 'blue',
    nombreProjets: item.nombreProjets,
  };
};

export const mapDomains = (items: ApiDomain[]): Domain[] =>
  items.map(mapDomain);
