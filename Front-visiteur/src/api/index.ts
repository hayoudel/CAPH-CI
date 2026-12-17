import { apiGet, apiPost, apiFetch } from './client';

import type {
  AgendaEvent,
  ApiAgendaEvent,
  Domain,
  ApiDomain,
  ApiDomainDetail,
  FormReceipt,
  MediaItem,
  NewsItem,
  NewsApiResponse,
  ApiNewsItem,
  OPH,
  Opportunity,
  Paginated,
PaginatedNews,
ApiLoginResponse,
  Project,
  Resource,
  SiteSettings,
  Testimonial,
  ApiImpactStory,
  PartnershipStatus,
  SessionResponse,
  MembershipRequestView,
  SuiviDossier,
  OphPublique,
  ApiConsultingExpertise,
  ApiDelegation,
  Delegation,
  PiecesAdhesion,
  ApiIndicator,
  Indicator,
  ApiSiteInfo,
  ApiHomeData,
  ApiPartner

} from '../types/index';
import { mapDelegations } from '../utils/delegationMapper';
import { mapDomains } from '../utils/domainMapper';
import type {
  ContactValues, DonationValues, FundingValues, LoginValues, MembershipValues, PartnershipValues, QuoteValues,
} from '../schemas/forms';

export type ListParams = { page?: number; pageSize?: number; q?: string };

const mapImpactStory = (item: ApiImpactStory): Testimonial => ({
  id: String(item.id),
  author: item.nomTemoin,
  role: item.fonctionTemoin,
  quote: item.recit,
  photoUrl: item.photoUrl,
  texteAlternatif: item.texteAlternatif,
  projectTitle: item.projet?.titre ?? null,
});
const mapIndicator = (item: ApiIndicator): Indicator => ({
  id: String(item.id),
  code: item.code,
  label: item.libelle,
  value: item.valeur,
  prefix: item.prefixe ?? '',
  unit: item.unite ?? '',
  description: item.description ?? '',
  icon: item.icone ?? '',
  color: item.couleur ?? '',
  history: item.historique.map((entry) => ({
    period: entry.periode,
    value: entry.valeur,
  })),
});

const mapNewsItem = (item: ApiNewsItem): NewsItem => ({
  id: String(item.id),
  slug: item.slug,
  title: item.titre,
  category: item.categorie?.libelle ?? 'Actualités',
  date: item.datePublication,
  summary: item.resume ?? '',
  image: item.imageUrl ?? '',
  imageAlt: item.texteAlternatif ?? item.titre,
  content: item.contenu ?? '',
  misEnAvant: item.misEnAvant,
  domaine: item.domaine
    ? {
      id: item.domaine.id,
      slug: item.domaine.slug,
      title: item.domaine.titre,
      icon: item.domaine.icone,
    }
    : null,
  projet: item.projet
    ? {
      id: item.projet.id,
      slug: item.projet.slug,
      title: item.projet.titre,
    }
    : null,
  organisation: item.adherent
    ? {
      denomination: item.adherent.denomination,
      sigle: item.adherent.sigle,
      logoUrl: item.adherent.logoUrl,
    }
    : null,

});

const mapAgendaEvent = (event: ApiAgendaEvent): AgendaEvent => ({
  id: String(event.id),
  slug: event.slug,
  title: event.titre,
  type: event.type?.libelle ?? 'Événement',

  // On conserve les dates originales de l'API
  dateDebut: event.dateDebut,
  dateFin: event.dateFin,

  date: new Date(event.dateDebut).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Abidjan',
  }),

  time: event.journeeEntiere
    ? 'Toute la journée'
    : `${new Date(event.dateDebut).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Abidjan',
    })} - ${new Date(event.dateFin).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Abidjan',
    })}`,

  location: event.lieu ?? 'Lieu à préciser',
  description: event.description ?? '',
  image: '',
});

export const api = {
  settings: () => apiGet<SiteSettings>('/settings'),


  home: () =>
    apiFetch<ApiHomeData>('/public/home', {
      method: 'GET',
      auth: false,
    }),

  domains: async (): Promise<Domain[]> => {
    const response = await apiFetch<ApiDomain[]>('/public/domains', {
      method: 'GET',
      auth: false,
    });

    return mapDomains(response);
  },

  domain: async (slug: string): Promise<ApiDomainDetail> => {
    return apiFetch<ApiDomainDetail>(
      `/public/domains/${encodeURIComponent(slug)}`,
      {
        method: 'GET',
        auth: false,
      },
    );
  }, projects: (params?: ListParams) => apiGet<Paginated<Project>>('/projects', params),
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
} satisfies PaginatedNews<NewsItem>;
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
  agendaEvent: async (slug: string) => {
    const event = await apiFetch<ApiAgendaEvent>(
      `/public/events/${encodeURIComponent(slug)}`,
      {
        method: 'GET',
        auth: false,
      }
    );

    return mapAgendaEvent(event);
  },

  delegations: async (): Promise<Delegation[]> => {
    const response = await apiFetch<ApiDelegation[]>('/public/delegations', {
      method: 'GET',
      auth: false,
    });

    return mapDelegations(response);
  },

  delegation: async (id: string): Promise<Delegation> => {
    const response = await apiFetch<ApiDelegation>(
      `/public/delegations/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        auth: false,
      },
    );

    return mapDelegations([response])[0];
  },


  opportunities: () => apiGet<Opportunity[]>('/opportunities'),
  opportunity: (id: string) => apiGet<Opportunity>(`/opportunities/${id}`),
  organizations: () => apiGet<OPH[]>('/organizations'),
  organization: (id: string) => apiGet<OPH>(`/organizations/${id}`),
  media: () => apiGet<MediaItem[]>('/media'),
  resources: () => apiGet<Resource[]>('/resources'),
  resource: (id: string) => apiGet<Resource>(`/resources/${id}`),

  testimonials: async (): Promise<Testimonial[]> => {
    const response = await apiFetch<ApiImpactStory[]>('/public/impact-stories', {
      method: 'GET',
      auth: false,
    });

    return response.map(mapImpactStory);
  },
  partnershipRequests: (data: {
    organisation: string;
    responsable: string;
    fonction: string;
    telephone: string;
    email: string;
    domainePartenariat: string;
    typeCollaboration: string;
    message: string;
  }) =>
    apiFetch('/public/partnership-requests', {
      method: 'POST',
      auth: false,
      body: data,
    }),
  submitContact: (v: ContactValues) => apiPost<FormReceipt>('/forms/contact', v),
  submitMembership: (v: MembershipValues) => apiPost<FormReceipt>('/forms/membership', v),
  submitPartnership: (v: PartnershipValues) => apiPost<FormReceipt>('/forms/partnership', v),
  submitQuoteRequest: (v: QuoteValues) => apiPost<FormReceipt>('/forms/quote-request', v),
  submitFundingInterest: (v: FundingValues) => apiPost<FormReceipt>('/forms/funding-interest', v),
  submitDonationInterest: (v: DonationValues) => apiPost<FormReceipt>('/forms/donation-interest', v),

login: (v: LoginValues) =>
  apiFetch<ApiLoginResponse>('/auth/login?espace=membres', {
    method: 'POST',
    body: {
      email: v.email,
      motDePasse: v.password,
    },
    auth: false,
  }),



  logout: () =>
    apiFetch<{ ok: true }>('/auth/logout', {
      method: 'POST',
      auth: false,
    }),


  // Ajouter une pièce jointe
  uploadAttachment: (id: string, formData: FormData) =>
    apiFetch<void>(`/public/attachments/${id}`, {
      method: 'POST',
      auth: false,
      body: formData,
    }),

  // Supprimer une pièce jointe
  removeAttachment: (id: string, attachmentId: string | number) =>
    apiFetch<void>(`/public/attachments/${id}/${attachmentId}`, {
      method: 'DELETE',
      auth: false,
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
  // Suivi d'une demande d'adhésion
  trackMembershipRequest: (data: {
    numeroDossier: string;
    email: string;
  }) =>
    apiFetch<SuiviDossier>('/public/membership-requests/track', {
      method: 'POST',
      auth: false,
      body: data,
    }),

  // Envoyer un complément à une demande d'adhésion
  submitMembershipComplement: (data: {
    numeroDossier: string;
    email: string;
    message?: string;
    fichiers: File[];
  }) => {
    const body = new FormData();

    body.append('numeroDossier', data.numeroDossier);
    body.append('email', data.email);

    if (data.message) {
      body.append('message', data.message);
    }

    body.append(
      'typesPieces',
      JSON.stringify(data.fichiers.map(() => 'Complément')),
    );

    data.fichiers.forEach((fichier) => {
      body.append('pieces', fichier);
    });

    return apiFetch<SuiviDossier>(
      '/public/membership-requests/complement',
      {
        method: 'POST',
        auth: false,
        body,
      },
    );
  },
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

  // Annuaire public des organisations (OPH)
  directoryOrganizations: (params?: {
  q?: string;
  regionId?: string;
  typeHandicapId?: string;
  delegationId?: string;
  page?: number;
  limit?: number;
}) =>
  apiFetch<Paginated<OphPublique>>('/public/oph', {
    auth: false,
    params,
  }),

  directoryOrganization: (id: string) =>
    apiFetch<OphPublique>(`/public/oph/${id}`, {
      auth: false,
    }),
  consulting: async () => {
    const response = await apiFetch<{
      expertises: ApiConsultingExpertise[];
    }>('/public/consulting', {
      method: 'GET',
      auth: false,
    });

    return response.expertises;
  },
  // Récupérer les pièces justificatives des demandes d'adhésion
  membershipPieces: () =>
    apiFetch<PiecesAdhesion>(
      '/public/membership-requests/requirements',
      {
        auth: false,
      },
    ),
  indicators: async (): Promise<Indicator[]> => {
    const response = await apiFetch<ApiIndicator[]>('/public/indicators', {
      method: 'GET',
      auth: false,
    });

    return response.map(mapIndicator);
  },
  siteInfo: () =>
    apiFetch<ApiSiteInfo>('/public/site', {
      method: 'GET',
      auth: false,
    }),
  // Récupérer les partenaires publics
  partners: () =>
    apiFetch<ApiPartner[]>('/public/partners', {
      method: 'GET',
      auth: false,
    }),
};

