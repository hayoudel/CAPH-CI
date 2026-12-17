import { API_BASE_URL, apiGet, apiPost } from './client';
import type {
  AgendaEvent, AuthSession, ConsultingData, ConsultingTraining, Delegation, Domain, FormReceipt, HomeData, MediaItem, NewsItem, OPH,
  Opportunity, Paginated, Partner, Project, Resource, SiteSettings, Testimonial, PartnershipStatus,
} from '../types';
import type {
  ContactValues, DonationValues, FundingValues, LoginValues, MembershipValues, PartnershipValues, QuoteValues, TrainingRegistrationValues,
} from '../schemas/forms';

export type ListParams = { page?: number; pageSize?: number; q?: string };

/** Réponses brutes de l'API publique (noms de champs métier) → modèles du site public. */
type Raw = Record<string, any>;

const libelle = (o?: Raw) => o?.libelle ?? o?.titre ?? o?.nom ?? '';
const dateJour = (v?: string | null) => (v ? new Date(v).toISOString().slice(0, 10) : '');
const heure = (v?: string | null) => (v ? new Date(v).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '');
const lignes = (v?: string | null) => (v ? v.split(/\r?\n/).map(x => x.trim()).filter(Boolean) : []);
const image = (v?: string | null) => v ?? '';

function listePublique<T>(raw: Raw, adapt: (item: Raw) => T): Paginated<T> {
  const items: Raw[] = Array.isArray(raw) ? raw : (raw?.items ?? []);
  const meta: Raw = raw?.meta ?? {};
  const total = raw?.total ?? meta.total ?? items.length;
  const page = raw?.page ?? meta.page ?? 1;
  const pageSize = raw?.pageSize ?? meta.limit ?? 20;
  return {
    items: items.map(adapt),
    total,
    page,
    pageSize,
    totalPages: raw?.totalPages ?? meta.totalPages ?? Math.max(1, Math.ceil(total / pageSize)),
  };
}

function projetDepuisApi(p: Raw): Project {
  if ('title' in p) return p as Project; // Fixtures de test : déjà au format du site
  const debut = p.dateDebut as string | null | undefined;
  const fin = p.dateFin as string | null | undefined;
  const statut: Project['status'] = p.statut === 'EN_COURS' ? 'En cours' : p.statut === 'TERMINE' ? 'Terminé' : 'Planifié';
  return {
    id: String(p.id),
    title: p.titre ?? '',
    domain: libelle(p.domaine),
    region: libelle(p.region),
    zone: p.zone ?? '',
    status: statut,
    year: debut ? new Date(debut).getFullYear() : new Date().getFullYear(),
    target: libelle(p.publicCible),
    duration: debut || fin ? [dateJour(debut), dateJour(fin)].filter(Boolean).join(' → ') : '',
    partners: (p.partenaires ?? []).map((x: Raw) => libelle(x.partenaire)),
    description: p.resume ?? p.presentation ?? '',
    objectives: lignes(p.objectifs),
    activities: lignes(p.activites),
    results: lignes(p.resultats),
    image: image(p.imageUrl),
    beneficiaries: Number(p.beneficiaires ?? 0),
    relatedNewsIds: [],
    media: [],
    docs: [],
  };
}

function actualiteDepuisApi(n: Raw): NewsItem {
  if ('title' in n) return n as NewsItem;
  return {
    id: String(n.id),
    title: n.titre ?? '',
    category: libelle(n.categorie),
    date: dateJour(n.datePublication ?? n.datePlanifiee),
    summary: n.resume ?? '',
    image: image(n.imageUrl),
    content: n.contenu ?? n.resume ?? '',
  };
}

function evenementDepuisApi(e: Raw): AgendaEvent {
  if ('title' in e) return e as AgendaEvent;
  return {
    id: String(e.id),
    title: e.titre ?? '',
    type: libelle(e.type),
    date: dateJour(e.dateDebut),
    time: e.journeeEntiere ? 'Toute la journée' : heure(e.dateDebut),
    location: e.lieu ?? '',
    description: e.description ?? '',
    image: image(e.imageUrl),
  };
}

const CATEGORIES_OPPORTUNITE: Opportunity['category'][] = ['Emploi', 'Stage', 'Formation', 'Bourse', 'Appel à projets', 'Financement', 'Partenariat'];
function opportuniteDepuisApi(o: Raw): Opportunity {
  if ('title' in o) return o as Opportunity;
  const type = libelle(o.type);
  return {
    id: String(o.id),
    title: o.titre ?? '',
    organization: o.organisme ?? libelle(o.adherent),
    category: (CATEGORIES_OPPORTUNITE.includes(type as Opportunity['category']) ? type : 'Partenariat') as Opportunity['category'],
    sector: libelle(o.secteur),
    region: libelle(o.region),
    deadline: dateJour(o.dateLimite),
    summary: o.description ?? '',
  };
}

function partenaireDepuisApi(p: Raw): Partner {
  return {
    id: String(p.id),
    nom: p.nom ?? '',
    sigle: p.sigle ?? null,
    logoUrl: p.logoUrl ?? null,
    siteWeb: p.siteWeb ?? null,
    pays: p.pays ?? null,
    description: p.description ?? null,
  };
}

function domaineDepuisApi(d: Raw): Domain {
  if (d.title !== undefined) return d as Domain; // fixtures MSW
  return {
    id: d.slug ?? String(d.id),
    icon: d.icone ?? '',
    title: d.titre ?? '',
    description: d.resume ?? '',
    color: d.couleur ?? 'blue',
    content: d.contenu ?? undefined,
  };
}

const taille = (o?: number | null) => (o ? (o > 1_048_576 ? `${(o / 1_048_576).toFixed(1)} Mo` : `${Math.max(1, Math.round(o / 1024))} Ko`) : undefined);
const TYPES_FICHIER: Record<string, string> = { 'application/pdf': 'PDF', 'application/msword': 'Word', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word', 'application/vnd.ms-excel': 'Excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel', 'application/vnd.ms-powerpoint': 'PowerPoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint', 'application/zip': 'ZIP', 'text/csv': 'CSV' };
/** URL absolue de téléchargement d'un document public. */
export const documentDownloadUrl = (id: string | number) => `${API_BASE_URL}/public/documents/${id}/download`;

function documentDepuisApi(d: Raw): Resource {
  if (d.title !== undefined) return d as Resource; // fixtures MSW
  return {
    id: String(d.id),
    title: d.titre ?? '',
    category: libelle(d.categorie),
    type: TYPES_FICHIER[d.mimeType] ?? (d.nomFichier?.split('.').pop()?.toUpperCase() || 'Fichier'),
    date: d.annee ? String(d.annee) : dateJour(d.updatedAt),
    author: 'CAPH-CI',
    description: d.description ?? '',
    size: taille(d.taille),
    downloadUrl: documentDownloadUrl(d.id),
  };
}

const fcfa = (n?: number | null) => (n == null ? 'Sur devis' : `${new Intl.NumberFormat('fr-FR').format(n)} FCFA`);
function formationDepuisApi(f: Raw): ConsultingTraining {
  if (f.title !== undefined) return f as ConsultingTraining; // fixtures MSW
  return {
    id: String(f.id),
    title: f.titre ?? '',
    duration: f.duree ?? '—',
    level: f.publicVise ?? 'Tous publics',
    price: fcfa(f.prix),
    format: f.modalite ?? '—',
    description: f.description ?? '',
    objectives: [],
    audience: f.publicVise ?? '—',
    certification: false,
    service: f.expertise?.titre ?? undefined,
    dateSession: f.dateSession ? dateJour(f.dateSession) : undefined,
    lieu: f.lieu ?? undefined,
    inscriptionOuverte: !!f.inscriptionOuverte,
    placesRestantes: f.placesRestantes ?? null,
  };
}

function cabinetDepuisApi(c: Raw): ConsultingData {
  if (c.services !== undefined && c.trainings !== undefined) return c as ConsultingData; // fixtures MSW
  return {
    infos: c.infos ?? {},
    services: (c.expertises ?? []).map((e: Raw) => ({ id: String(e.id), icon: e.icone ?? '', title: e.titre ?? '', description: e.description ?? '' })),
    trainings: (c.formations ?? []).map(formationDepuisApi),
    catalogue: c.catalogue ? documentDepuisApi(c.catalogue) : null,
  };
}

export const api = {
  settings: () => apiGet<SiteSettings>('/settings'),
  home: () => apiGet<HomeData>('/home'),
  domains: async () => (await apiGet<Raw[]>('/public/domains')).map(domaineDepuisApi),
  domain: async (id: string) => domaineDepuisApi(await apiGet<Raw>(`/public/domains/${id}`)),
  projects: async (params?: ListParams) =>
    listePublique(
      await apiGet<Raw>('/public/projects', { page: params?.page, limit: params?.pageSize, q: params?.q }),
      projetDepuisApi,
    ),
  project: async (id: string) => projetDepuisApi(await apiGet<Raw>(`/public/projects/${id}`)),
  news: (params?: ListParams) => apiGet<Paginated<NewsItem>>('/news', params),
  newsItem: (id: string) => apiGet<NewsItem>(`/news/${id}`),
  agenda: async () => (await apiGet<Raw[]>('/public/events', { periode: 'toutes' })).map(evenementDepuisApi),
  agendaEvent: async (id: string) => evenementDepuisApi(await apiGet<Raw>(`/public/events/${id}`)),
  delegations: () => apiGet<Delegation[]>('/delegations'),
  delegation: (id: string) => apiGet<Delegation>(`/delegations/${id}`),
  opportunities: async (params?: ListParams) =>
    listePublique(
      await apiGet<Raw>('/public/opportunities', { echeance: 'toutes', page: params?.page, limit: params?.pageSize, q: params?.q }),
      opportuniteDepuisApi,
    ),
  opportunity: async (id: string) => opportuniteDepuisApi(await apiGet<Raw>(`/public/opportunities/${id}`)),
  organizations: () => apiGet<OPH[]>('/organizations'),
  organization: (id: string) => apiGet<OPH>(`/organizations/${id}`),
  partners: async () => (await apiGet<Raw[]>('/public/partners')).map(partenaireDepuisApi),
  media: () => apiGet<MediaItem[]>('/media'),
  // Documents rendus publics par le back-office (accès Public, publiés, validés) : tous, sans pagination côté site
  resources: async () => listePublique(await apiGet<Raw>('/public/documents', { limit: 100 }), documentDepuisApi).items,
  resource: async (id: string) => {
    const tous = await listePublique(await apiGet<Raw>('/public/documents', { limit: 100 }), documentDepuisApi).items;
    const r = tous.find((x) => x.id === id);
    if (!r) throw new Error('Document introuvable.');
    return r;
  },
  consulting: async () => cabinetDepuisApi(await apiGet<Raw>('/public/consulting')),
  consultingTraining: async (id: string) => formationDepuisApi(await apiGet<Raw>(`/public/consulting/trainings/${id}`)),
  testimonials: () => apiGet<Testimonial[]>('/testimonials'),
  trackPartnership: (reference: string) => apiGet<PartnershipStatus>(`/forms/partnership/status/${encodeURIComponent(reference)}`),

  submitContact: (v: ContactValues) => apiPost<FormReceipt>('/forms/contact', v),
  submitMembership: (v: MembershipValues) => apiPost<FormReceipt>('/forms/membership', v),
  submitPartnership: async (v: PartnershipValues) => {
    const r = await apiPost<Raw>('/public/partnership-requests', {
      organisation: v.organisation,
      typeOrganisation: v.typeOrganisation,
      responsable: v.responsable,
      fonction: v.fonction || undefined,
      telephone: v.telephone,
      email: v.email,
      siteWeb: v.siteWeb || undefined,
      domainePartenariat: v.domainePartenariat,
      typeCollaboration: v.typeCollaboration,
      message: v.message,
    });
    return {
      simulated: false,
      reference: r.reference ?? '',
      receivedAt: r.createdAt ?? new Date().toISOString(),
      message: r.message ?? 'Votre demande a bien été envoyée.',
    } as FormReceipt;
  },
  /** Demande de devis → Espace CAPH-CI › Cabinet de conseil › Devis. `serviceId` : id du service s'il a été choisi dans la liste. */
  submitQuoteRequest: async (v: QuoteValues & { serviceId?: string }) => {
    const r = await apiPost<Raw>('/public/consulting/quote-requests', {
      organisation: v.organisation,
      nomContact: v.contact,
      telephone: v.telephone,
      email: v.email,
      expertiseId: v.serviceId && /^\d+$/.test(v.serviceId) ? Number(v.serviceId) : undefined,
      besoin: `Service souhaité : ${v.service}\n\n${v.message}`,
    });
    return { simulated: false, reference: r.reference ?? '', receivedAt: r.createdAt ?? new Date().toISOString(), message: r.message ?? 'Votre demande a bien été envoyée.' } as FormReceipt;
  },
  /** Inscription à une formation publiée (inscriptions ouvertes) → Formulaire › Inscriptions. */
  registerTraining: async (id: string, v: TrainingRegistrationValues) => {
    const r = await apiPost<Raw>(`/public/consulting/trainings/${id}/registrations`, {
      nomPrenoms: v.nomPrenoms, email: v.email, telephone: v.telephone || undefined, organisation: v.organisation || undefined, besoinsAccessibilite: v.besoinsAccessibilite || undefined,
    });
    return { simulated: false, reference: String(r.id ?? ''), receivedAt: r.createdAt ?? new Date().toISOString(), message: r.message ?? 'Votre inscription a bien été enregistrée.' } as FormReceipt;
  },
  submitFundingInterest: (v: FundingValues) => apiPost<FormReceipt>('/forms/funding-interest', v),
  submitDonationInterest: (v: DonationValues) => apiPost<FormReceipt>('/forms/donation-interest', v),

  login: (v: LoginValues) => apiPost<AuthSession>('/auth/login', v),
  logout: () => apiPost<{ ok: true }>('/auth/logout', {}),
};
