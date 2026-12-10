import { apiGet, apiPost, apiFetch } from './client';

import type {
  AgendaEvent,
  ApiAgendaEvent,
  Delegation,
  Domain,
  FormReceipt,
  HomeData,
  MediaItem,
  NewsItem,
  NewsApiResponse,
  ApiNewsItem,
  OPH,
  Opportunity,
  Paginated,
  Project,
  Resource,
  SiteSettings,
  Testimonial,
  PartnershipStatus,
  SessionResponse,
  MembershipRequirements,
  MembershipCategory,
  MembershipRequestView,
  TrackResult,
  DirectoryFilters,
  PublicOrganization
} from '../types/index';


import type {
  ContactValues, DonationValues, FundingValues, LoginValues, MembershipValues, PartnershipValues, QuoteValues,
} from '../schemas/forms';

export type ListParams = { page?: number; pageSize?: number; q?: string };
const mapNewsItem = (item: ApiNewsItem): NewsItem => ({
  id: String(item.id),
  slug: item.slug,
  title: item.titre,
  category: item.categorie?.libelle ?? 'Actualités',
  date: item.datePublication,
  summary: item.resume,
  image: item.imageUrl ?? '',
  content: item.contenu ?? '',
});
const mapAgendaEvent = (event: ApiAgendaEvent): AgendaEvent => ({
  id: String(event.id),
  title: event.titre,
  type: event.type?.libelle ?? 'Événement',
date: new Date(event.dateDebut).toLocaleDateString('fr-FR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
}),  time: event.journeeEntiere
    ? 'Toute la journée'
    : `${new Date(event.dateDebut).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })} - ${new Date(event.dateFin).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`,
  location: event.lieu ?? 'Lieu à préciser',
  description: event.description ?? '',
  image: '',
});
export const api = {
  settings: () => apiGet<SiteSettings>('/settings'),
  home: () => apiGet<HomeData>('/home'),
  domains: () => apiGet<Domain[]>('/domains'),
  domain: (id: string) => apiGet<Domain>(`/domains/${id}`),
  projects: (params?: ListParams) => apiGet<Paginated<Project>>('/projects', params),
  project: (id: string) => apiGet<Project>(`/projects/${id}`),
  news: async (params?: ListParams) => {
    const response = await apiGet<NewsApiResponse>('/public/news', {
      page: params?.page,
      limit: params?.pageSize,
      q: params?.q,
    });

    return {
      items: response.items.map(mapNewsItem),
      total: response.meta.total,
      page: response.meta.page,
      pageSize: response.meta.limit,
      totalPages: response.meta.totalPages,
    } satisfies Paginated<NewsItem>;
  },
  newsItem: async (slug: string) => {
    const item = await apiGet<ApiNewsItem>(
      `/public/news/${encodeURIComponent(slug)}`
    );

    return mapNewsItem(item);
  },
  agenda: async () => {
    const events = await apiFetch<ApiAgendaEvent[]>('/public/events', {
      method: 'GET',
      auth: false,
    });

    return events.map(mapAgendaEvent);
  }, 
  agendaEvent: (id: string) => apiGet<AgendaEvent>(`/agenda/${id}`),
  delegations: () => apiGet<Delegation[]>('/delegations'),
  delegation: (id: string) => apiGet<Delegation>(`/delegations/${id}`),
  opportunities: () => apiGet<Opportunity[]>('/opportunities'),
  opportunity: (id: string) => apiGet<Opportunity>(`/opportunities/${id}`),
  organizations: () => apiGet<OPH[]>('/organizations'),
  organization: (id: string) => apiGet<OPH>(`/organizations/${id}`),
  media: () => apiGet<MediaItem[]>('/media'),
  resources: () => apiGet<Resource[]>('/resources'),
  resource: (id: string) => apiGet<Resource>(`/resources/${id}`),
  testimonials: () => apiGet<Testimonial[]>('/testimonials'),
  trackPartnership: (reference: string) => apiGet<PartnershipStatus>(`/forms/partnership/status/${encodeURIComponent(reference)}`),

  submitContact: (v: ContactValues) => apiPost<FormReceipt>('/forms/contact', v),
  submitMembership: (v: MembershipValues) => apiPost<FormReceipt>('/forms/membership', v),
  submitPartnership: (v: PartnershipValues) => apiPost<FormReceipt>('/forms/partnership', v),
  submitQuoteRequest: (v: QuoteValues) => apiPost<FormReceipt>('/forms/quote-request', v),
  submitFundingInterest: (v: FundingValues) => apiPost<FormReceipt>('/forms/funding-interest', v),
  submitDonationInterest: (v: DonationValues) => apiPost<FormReceipt>('/forms/donation-interest', v),
  login: (v: LoginValues, rememberMe = false) =>
    apiFetch<SessionResponse>('/auth/login', {
      method: 'POST',
      body: { ...v, rememberMe },
      auth: false,
    }),

  logout: () =>
    apiFetch<{ ok: true }>('/auth/logout', {
      method: 'POST',
      auth: false,
    }),
  // Adhésion
  membershipRequirements: (category = 'PM_ORGANISATION') =>
    apiFetch<MembershipRequirements>('/adhesions/requirements', {
      params: { category },
      auth: false,
    }),

  membershipCategories: () =>
    apiFetch<MembershipCategory[]>('/adhesions/categories', {
      auth: false,
    }),
  // Récupérer un dossier
  membershipRequest: (id: string, code: string) =>
    apiFetch<MembershipRequestView>(`/adhesions/requests/${id}`, {
      auth: false,
      headers: { 'x-tracking-code': code },
    }),

  // Ajouter une pièce justificative
  uploadMembershipDocument: (id: string, code: string, formData: FormData) =>
    apiFetch<MembershipRequestView>(`/adhesions/requests/${id}/documents`, {
      method: 'POST',
      auth: false,
      headers: { 'x-tracking-code': code },
      body: formData,
    }),

  // Supprimer une pièce justificative
  removeMembershipDocument: (id: string, docId: string, code: string) =>
    apiFetch<void>(`/adhesions/requests/${id}/documents/${docId}`, {
      method: 'DELETE',
      auth: false,
      headers: { 'x-tracking-code': code },
    }),

  // Déposer définitivement le dossier
  submitMembershipRequest: (
    id: string,
    code: string,
    data: {
      acceptAccuracy: boolean;
      acceptStatutes: boolean;
      acceptDataProcessing: boolean;
      signerName: string;
      publicationConsent: boolean;
    },
  ) =>
    apiFetch<{ reference: string }>(`/adhesions/requests/${id}/submit`, {
      method: 'POST',
      auth: false,
      headers: { 'x-tracking-code': code },
      body: data,
    }),
  trackMembership: (data: {
    reference: string;
    email: string;
    code: string;
  }) =>
    apiFetch<TrackResult>('/adhesions/track', {
      method: 'POST',
      auth: false,
      body: data,
    }),
  // Créer une nouvelle demande d'adhésion
  createMembershipRequest: (data: {
    categoryCode: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone?: string;
    requestType: 'FIRST' | 'RENEWAL';
  }) =>
    apiFetch<{ id: string; trackingCode: string }>(
      '/adhesions/requests',
      {
        method: 'POST',
        auth: false,
        body: data,
      }
    ),

  // Modifier une demande d'adhésion
  updateMembershipRequest: (
    id: string,
    code: string,
    data: Record<string, unknown>
  ) =>
    apiFetch<MembershipRequestView>(
      `/adhesions/requests/${id}`,
      {
        method: 'PATCH',
        auth: false,
        headers: { 'x-tracking-code': code },
        body: data,
      }
    ),

  // Abandonner une demande d'adhésion
  withdrawMembershipRequest: (id: string, code: string) =>
    apiFetch<void>(
      `/adhesions/requests/${id}/withdraw`,
      {
        method: 'POST',
        auth: false,
        headers: { 'x-tracking-code': code },
      }
    ),

  // Annuaire public des organisations
  directoryFilters: () =>
    apiFetch<DirectoryFilters>('/annuaire/filters', {
      auth: false,
    }),

  directoryOrganizations: (params?: {
    q?: string;
    regionId?: string;
    domainId?: string;
    typeHandicapId?: string;
    page?: number;
    limit?: number;
  }) =>
    apiFetch<{
      data: PublicOrganization[];
      meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>('/annuaire/organizations', {
      auth: false,
      params,
    }),

  directoryOrganization: (id: string) =>
    apiFetch<PublicOrganization>(`/annuaire/organizations/${id}`, {
      auth: false,
    }),

};
