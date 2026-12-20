import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type ListParams } from '../api';


// ─── Query Keys ─────────────────────────────────────

export const queryKeys = {
  settings: ['settings'] as const,
  home: ['home'] as const,
  domains: ['domains'] as const,
  projects: (p?: ListParams) => ['projects', p ?? {}] as const,
  news: (p?: ListParams) => ['news', p ?? {}] as const,
  agenda: ['agenda'] as const,
  delegations: ['delegations'] as const,
opportunities: (p?: ListParams) =>
  ['opportunities', p ?? {}] as const,
  organizations: ['organizations'] as const,
  media: ['media'] as const,
  resources: ['resources'] as const,
  testimonials: ['testimonials'] as const,
  consulting: ['consulting'] as const,
  indicators: ['indicators'] as const,
  siteInfo: ['siteInfo'] as const,
  partners: ['partners'] as const,
  references: ['references'] as const,
  albums: ['albums'] as const,

  // Adhésions
  membershipCategories: ['membership', 'categories'] as const,
  membershipRequirements: (category: string) =>
    ['membership', 'requirements', category] as const,
  membershipRequest: (id?: string) =>
    ['membership', 'request', id] as const,
};

// ─── Hooks existants ─────────────────────────────────

export const useSettings = () =>
  useQuery({ queryKey: queryKeys.settings, queryFn: api.settings });

export const useHome = () =>
  useQuery({ queryKey: queryKeys.home, queryFn: api.home });

export const useDomains = () =>
  useQuery({ queryKey: queryKeys.domains, queryFn: api.domains });

export const useDomain = (slug: string) =>
  useQuery({
    queryKey: [...queryKeys.domains, slug],
    queryFn: () => api.domain(slug),
    enabled: Boolean(slug),
  });
export const useReferences = () =>
  useQuery({
    queryKey: queryKeys.references,
    queryFn: api.references,
  });
export const useProjects = (params?: ListParams) =>
  useQuery({
    queryKey: queryKeys.projects(params),
    queryFn: () => api.projects(params),
    placeholderData: previousData => previousData,
  });
  export const useProject = (slug?: string) =>
  useQuery({
    queryKey: ['projects', 'detail', slug],
    queryFn: () => api.project(slug!),
    enabled: Boolean(slug),
  });

export const useNews = (params?: ListParams) =>
  useQuery({
    queryKey: queryKeys.news(params),
    queryFn: () => api.news(params),
    select: d => d.items,
  });

export const useNewsItem = (slug?: string) =>
  useQuery({
    queryKey: ['news', 'detail', slug],
    queryFn: () => api.newsItem(slug!),
    enabled: Boolean(slug),
  });

export const useAgenda = () =>
  useQuery({ queryKey: queryKeys.agenda, queryFn: api.agenda });

export const useAgendaEvent = (slug?: string) =>
  useQuery({
    queryKey: ['agenda', 'detail', slug],
    queryFn: () => api.agendaEvent(slug!),
    enabled: Boolean(slug),
  });
  export const useIndicators = () =>
  useQuery({
    queryKey: queryKeys.indicators,
    queryFn: api.indicators,
  });
  export const usePartners = () =>
  useQuery({
    queryKey: queryKeys.partners,
    queryFn: api.partners,
  });

export const useDelegations = () =>
  useQuery({ queryKey: queryKeys.delegations, queryFn: api.delegations });
export const useOpportunities = (params?: ListParams) =>
  useQuery({
    queryKey: queryKeys.opportunities(params),
    queryFn: () => api.opportunities(params),
    placeholderData: previousData => previousData,
  });
  export const useOpportunity = (slug: string) =>
  useQuery({
    queryKey: ['opportunity', slug],
    queryFn: () => api.opportunity(slug),
    enabled: Boolean(slug),
  });

export const useOrganizations = () =>
  useQuery({ queryKey: queryKeys.organizations, queryFn: api.organizations });

export const useMedia = (page: number) =>
  useQuery({
    queryKey: [...queryKeys.media, page],
    queryFn: () => api.media(page),
    placeholderData: previousData => previousData,
  });
export const useResources = (
  page: number,
  q?: string,
  categorieId?: number,
  annee?: number
) =>
  useQuery({
    queryKey: [...queryKeys.resources, page, q, categorieId, annee],
    queryFn: () => api.resources({ page, q, categorieId, annee }),
    placeholderData: previousData => previousData,
  });

export const useTestimonials = () =>
  useQuery({ queryKey: queryKeys.testimonials, queryFn: api.testimonials });

export const useConsulting = () =>
  useQuery({
    queryKey: queryKeys.consulting,
    queryFn: api.consulting,
  });

export const useSiteInfo = () =>
  useQuery({
    queryKey: queryKeys.siteInfo,
    queryFn: api.siteInfo,
  });
// Soumettre définitivement une demande
export const useSubmitMembershipRequest = () =>
  useMutation({
    mutationFn: ({
      id,
      code,
      data,
    }: {
      id: string;
      code: string;
      data: {
        acceptAccuracy: boolean;
        acceptStatutes: boolean;
        acceptDataProcessing: boolean;
        signerName: string;
        publicationConsent: boolean;
      };
    }) => api.submitMembershipRequest(id, code, data),
  });
// Liste des albums
export const useAlbums = () =>
  useQuery({
    queryKey: queryKeys.albums,
    queryFn: api.albums,
  });

// Détail d'un album avec ses médias
export const useAlbum = (slug: string) =>
  useQuery({
    queryKey: [...queryKeys.albums, slug],
    queryFn: () => api.album(slug),
    enabled: Boolean(slug),
  });

// Abandonner un brouillon
export const useWithdrawMembershipRequest = () =>
  useMutation({
    mutationFn: ({
      id,
      code,
    }: {
      id: string;
      code: string;
    }) => api.withdrawMembershipRequest(id, code),
  });
