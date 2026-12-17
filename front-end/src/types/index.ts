export type Domain = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  icon: string;
  title: string;
  description: string;
  color: string;
  /** Texte détaillé de la page du domaine (back-office → Domaines). */
  content?: string;
};

export type ProjectMedia = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  type: 'photo' | 'video';
  title: string;
  src: string;
  subtitles?: boolean;
  duration?: string;
};

export type ProjectDoc = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  type: string;
  description: string;
  date: string;
  downloadable: boolean;
  size?: string;
};

export type Project = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  domain: string;
  region: string;
  zone: string;
  status: 'En cours' | 'Terminé' | 'Planifié';
  year: number;
  target: string;
  duration: string;
  partners: string[];
  description: string;
  objectives: string[];
  activities: string[];
  results: string[];
  image: string;
  beneficiaries: number;
  relatedNewsIds: string[];
  media?: ProjectMedia[];
  docs?: ProjectDoc[];
};

export type NewsItem = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  image: string;
  content: string;
};

export type Delegation = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  name: string;
  level: 'régionale' | 'communale';
  /** District administratif (découpage de 2011). */
  district: string;
  chefLieu: string;
  /** Identifiant de la région de la carte contenant le repère (voir src/assets/ci-regions.json). */
  zoneId: string;
  lat: number;
  lng: number;
  // Volontairement absents : responsable, téléphone, email, effectifs — jamais inventés.
};

export type Opportunity = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  organization: string;
  category: 'Emploi' | 'Stage' | 'Formation' | 'Bourse' | 'Appel à projets' | 'Financement' | 'Partenariat';
  sector: string;
  region: string;
  deadline: string;
  summary: string;
};

export type OPH = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  name: string;
  region: string;
  type: string;
  domain: string;
  description: string;
  members: number;
  founded: number;
  contact: string;
  image: string;
};

export type Resource = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  category: string;
  type: string;
  date: string;
  author: string;
  description: string;
  pages?: number;
  size?: string;
  /** Lien de téléchargement (API publique). */
  downloadUrl?: string;
};

export type MediaItem = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  type: 'photo' | 'video';
  title: string;
  category: string;
  date: string;
  src: string;
  subtitles?: boolean;
  duration?: string;
};

export type AgendaEvent = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  title: string;
  type: string;
  date: string;
  time: string;
  location: string;
  description: string;
  image: string;
  objectives?: string[];
  organizers?: string[];
  contact?: string;
  practicalInfo?: string;
};

export type Partner = {
  id: string;
  nom: string;
  sigle: string | null;
  logoUrl: string | null;
  siteWeb: string | null;
  pays: string | null;
  description: string | null;
};

export type Stat = { label: string; value: string; icon: string };

export type SiteSettings = {
  name: string;
  tagline: string;
  email: string;
  phones: string[];
  address: string;
  /** Les coordonnées bancaires ne sont jamais exposées par l'API. */
  hasPublicBankDetails: false;
};

export type HomeData = { stats: Stat[] };

export type Testimonial = {
  id: string;
  author: string;
  role: string;
  quote: string;
  isProvisional?: boolean;
};

export type Paginated<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

export type FormKind = 'contact' | 'membership' | 'partnership' | 'quote-request' | 'funding-interest' | 'donation-interest';

export type FormReceipt = {
  /** `true` uniquement avec le mock ; l'API réelle enregistre la demande. */
  simulated?: boolean;
  reference: string;
  receivedAt: string;
  message: string;
};

export type AuthSession = { authenticated: boolean; prototype: true; displayName: string };
export type PartnershipStatusCode = 'recue' | 'en_analyse' | 'complement' | 'traitee';

export type PartnershipStatus = {
  reference: string;
  status: PartnershipStatusCode;
  label: string;
  message: string;
  updatedAt: string;
  /** Toujours vrai : statut fictif, aucune demande réelle n'est consultée. */
  simulated: true;
};
/** Cabinet de conseil (GET /public/consulting). */
export type ConsultingService = { id: string; icon: string; title: string; description: string };
export type ConsultingTraining = {
  id: string; title: string; duration: string; level: string; price: string; format: string; description: string;
  objectives: string[]; audience: string; certification: boolean; service?: string;
  dateSession?: string; lieu?: string; inscriptionOuverte?: boolean; placesRestantes?: number | null;
};
export type ConsultingInfos = {
  presentation?: string; mission?: string; adresse?: string; telephone?: string; email?: string | null;
  horaires?: string; imageUrl?: string | null; siteWeb?: string | null;
};
export type ConsultingData = { infos: ConsultingInfos; services: ConsultingService[]; trainings: ConsultingTraining[]; catalogue: Resource | null };
