import type { LucideIcon } from 'lucide-react';

export type Domain = {
  isProvisional?: boolean;
  id: string;
  slug?: string;
  icon: LucideIcon;
  title: string;
  description: string;
  color: string;
  nombreProjets?: number;
};


export interface ApiDomain {
  id: number;
  slug: string;
  titre: string;
  icone: string;
  resume: string | null;
  nombreProjets: number;
}
export interface ApiDomainDetail {
  id: number;
  slug: string;
  titre: string;
  icone: string;
  resume: string | null;
  contenu: string | null;
  projets: ApiDomainProject[];
  actualites: ApiDomainNews[];
}

export interface ApiDomainProject {
  id: number;
  slug: string;
  titre: string;
  resume: string | null;
  imageUrl: string | null;
}

export interface ApiDomainNews {
  id: number;
  slug: string;
  titre: string;
  resume: string | null;
  imageUrl: string | null;
  texteAlternatif: string | null;
  datePublication: string;
  datePlanifiee: string | null;
  misEnAvant: boolean;
  categorie: {
    id: number;
    libelle: string;
  };
  domaine: {
    id: number;
    slug: string;
    titre: string;
    icone: string;
  };
  adherent: {
    id: number;
    denomination: string;
    sigle: string | null;
    logoUrl: string | null;
  } | null;
  delegation: unknown | null;
}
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
  isProvisional?: boolean;
  id: string;
  slug: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  image: string;
  imageAlt?: string;
  content: string;
  misEnAvant?: boolean;
  domaine?: {
    id: number;
    slug: string;
    title: string;
    icon: string;
  } | null;
  projet?: {
    id: number;
    slug: string;
    title: string;
  } | null;
  organisation?: {
  denomination: string;
  sigle: string | null;
  logoUrl: string | null;
} | null;
};

export interface ApiNewsItem {
  id: number;
  slug: string;
  titre: string;
  resume: string;
  imageUrl: string | null;
  texteAlternatif: string | null;
  datePublication: string;
  datePlanifiee: string | null;
  misEnAvant: boolean;
  categorie: {
    id: number;
    libelle: string;
  } | null;
  domaine: {
    id: number;
    slug: string;
    titre: string;
    icone: string;
  } | null;
  adherent: {
  id: number;
  denomination: string;
  sigle: string | null;
  logoUrl: string | null;
} | null;
  delegation: unknown | null;
  contenu?: string;
  projet?: {
    id: number;
    slug: string;
    titre: string;
  } | null;
}

export interface NewsApiResponse {
  items: ApiNewsItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}


export interface ApiDelegation {
  id: number;
  nom: string;
  commune: string;
  responsableNom: string;
  telephone: string;
  email: string;
  adresse: string | null;
  description: string | null;
  statut: 'ACTIVE' | 'EN_CREATION' | string;
  region: {
    id: number;
    libelle: string;
  } | null;
  latitude: number | null;
  longitude: number | null;
  nombreOph: number;
}

export type Delegation = {
  id: string;
  name: string;
  commune: string;
  responsableNom: string;
  telephone: string;
  email: string;
  adresse: string | null;
  description: string | null;
  statut: string;
  region: string;
  zoneId: string | null;
  lat: number | null;
  lng: number | null;
  nombreOph: number;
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
  isProvisional?: boolean;
  id: string;
  slug: string;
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
export interface ApiAgendaEvent {
  id: number;
  slug: string;
  titre: string;
  dateDebut: string;
  dateFin: string;
  journeeEntiere: boolean;
  lieu: string | null;
  description: string | null;
  inscriptionOuverte: boolean;
  placesMax: number | null;
  type: {
    id: number;
    libelle: string;
  } | null;
  delegation: unknown | null;
  adherent: unknown | null;
  _count: {
    inscriptions: number;
  };
}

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
  /** Toujours vrai : aucune donnée n'est transmise ni stockée par le mock. */
  simulated: true;
  reference: string;
  receivedAt: string;
  message: string;
};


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
export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  permissions: string[];
  roleCodes: string[];
  organizationId: string | null;
  organizationName: string | null;
  organizationRole: {
    code: string;
    label: string;
  } | null;
  delegationIds: string[];
  isGlobalScope: boolean;
}

export interface SessionResponse {
  accessToken: string;
  expiresIn: number;
  user: SessionUser;
}

// ── Adhésion (Lot F3) ──

export interface RefItem {
  id: string;
  label: string;
}

export interface FieldSpec {
  label: string;
  type: 'text' | 'email' | 'phone' | 'url' | 'uuid' | 'uuidList';
  required: boolean;
  max?: number;
}

export type FieldSpecs = Record<string, Record<string, FieldSpec>>;

export interface DocSpec {
  type: string;
  label: string;
  requirement: 'REQUIRED' | 'RECOMMENDED' | 'OPTIONAL' | 'AFTER_ADMISSION';
}

export interface MembershipRequirements {
  category: {
    code: string;
    label: string;
    description: string | null;
    isOpen: boolean;
  };
  eligibility: {
    intro: string;
    criteria: string[];
  };
  conditions: string[];
  procedure: string[];
  documents: DocSpec[];
  fees: {
    code: string;
    label: string;
    amountFcfa: number;
    periodicity: string;
  }[];
  feesNotice: string;
  declarations: {
    acceptAccuracy: string;
    acceptStatutes: string;
    acceptDataProcessing: string;
  };
  fields: FieldSpecs | null;
  options: {
    regions: { id: string; name: string }[];
    delegations: {
      id: string;
      name: string;
      regionId: string | null;
    }[];
    domains: RefItem[];
    typesHandicap: RefItem[];
  };
}

export interface MembershipCategory {
  code: string;
  label: string;
  description: string | null;
  isOpen: boolean;
}
// ── Gestion des demandes d'adhésion ──

export interface MembershipDocument {
  id: string;
  type: string;
  label: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  reviewNote: string | null;
}

export interface MembershipRequestView {
  id: string;
  reference: string | null;
  status: string;
  statusLabel: string;
  canEdit: boolean;

  category: {
    code: string;
    label: string;
  };

  requestType: 'FIRST' | 'RENEWAL';
  existingMemberNumber: string | null;

  applicant: {
    name: string;
    email: string;
    phone: string | null;
  };

  delegationId: string | null;
  delegationOverrideReason: string | null;

  data: Record<string, Record<string, unknown>>;

  documents: MembershipDocument[];
  documentSpecs: DocSpec[];

  completeness: {
    missingFields: {
      field: string;
      message: string;
    }[];
    missingDocuments: {
      type: string;
      label: string;
    }[];
    complete: boolean;
  };

  submittedAt: string | null;
  updatedAt: string;
}
// ── Suivi des demandes d'adhésion ──

export interface TrackResult {
  reference: string;
  category: string;
  status: string;
  statusLabel: string;
  canEdit: boolean;

  submittedAt: string | null;
  lastActionAt: string | null;

  timeline: {
    date: string;
    label: string;
  }[];

  messages: {
    date: string;
    text: string;
  }[];

  documents: {
    label: string;
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    note: string | null;
  }[];

  decision: {
    outcome: string;
    outcomeLabel: string;
    decidedAt: string;
    motive: string | null;
  } | null;
}

export interface DirectoryFilters {
  regions: { id: string; name: string }[];
  domains: RefItem[];
  typesHandicap: RefItem[];
}

export interface PublicOrganization {
  id: string;
  name: string;
  acronym: string | null;
  region: { id: string; name: string } | null;
  commune: string | null;
  interventionZone: string | null;
  domains: RefItem[];
  typesHandicap: RefItem[];
  contact: {
    email: string | null;
    phone: string | null;
    website: string | null;
    postalAddress: string | null;
  };
}
export interface ApiConsultingExpertise {
  id: number;
  slug: string;
  titre: string;
  description: string | null;
  icone: string;
}

export interface ApiConsultingTraining {
  id: number;
  slug: string;
  titre: string;
  description: string | null;
  // On complétera selon la structure réelle du backend.
}
type TypeAdherent = 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE';
export type PiecesAdhesion = Record<TypeAdherent, { libelle: string; obligatoire: boolean }[]>;
export interface ApiConsultingResponse {
  expertises: ApiConsultingExpertise[];
  formations: ApiConsultingTraining[];
  catalogue: {
    id: number;
    titre: string;
    description: string;
    annee: number;
    nomFichier: string;
    mimeType: string;
    taille: number;
    telechargements: number;
    updatedAt: string;
    categorie: {
      id: number;
      libelle: string;
    };
  } | null;
}
export interface PieceAdhesion {
  libelle: string;
  obligatoire: boolean;
}
export interface PieceJointe { 
  id: number; 
  nomFichier: string; 
  mimeType: string; 
  taille: number;
   createdAt: string }

export interface SuiviDossier {
  numeroDossier: string;
  nature: 'PREMIERE_ADHESION' | 'RENOUVELLEMENT';
  typeDemandeur: TypeAdherent;
  demandeur: string;

  statut:
    | 'DEMANDE_RECUE'
    | 'VERIFICATION'
    | 'COMPLEMENT_DEMANDE'
    | 'VALIDATION_EN_COURS'
    | 'DECISION_COMMUNIQUEE';

  statutLibelle: string;
  complementDemande: string | null;
  decision: 'ACCEPTEE' | 'REFUSEE' | null;
  motifDecision: string | null;
  dateDecision: string | null;

  pieces: {
    typePiece: string;
    nomFichier: string;
    createdAt: string;
  }[];

  createdAt: string;
  updatedAt: string;
}