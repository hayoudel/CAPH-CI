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
 status: 'EN_COURS' | 'EN_SUSPENDU' | 'EN_PREPARATION' | 'TERMINE';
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
   beneficiariesText?: string;
  relatedNewsIds: string[];
  media?: ProjectMedia[];
  docs?: ProjectDoc[];
};


export interface ApiProject {
  id: number;
  slug: string;
  titre: string;
  resume: string;
  imageUrl: string | null;
  zone: string;
dateDebut: string | null;
dateFin: string | null;
  statut: 'EN_COURS' |'EN_SUSPENDU'|'EN_PREPARATION' | 'TERMINE';
  misEnAvant: boolean;
  beneficiaires: string;


  domaine: {
    id: number;
    slug: string;
    titre: string;
    icone: string;
  };

  region: {
    id: number;
    libelle: string;
  };

  publicCible: {
    id: number;
    libelle: string;
  } | null;

  adherent: unknown | null;

  partenaires: {
    role: string;
    partenaire: {
      id: number;
      nom: string;
      sigle: string;
      logoUrl: string | null;
    };
  }[];
}

export interface ApiProjectsResponse {
  items: ApiProject[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiProjectDetail extends ApiProject {
  presentation: string;
  objectifs: string;
  activites: string;
  resultats: string;
  budget: number | null;

  medias: unknown[];
  documents: unknown[];

  actualites: {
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
    };
    domaine: {
      id: number;
      slug: string;
      titre: string;
      icone: string;
    } | null;
    adherent: unknown | null;
    delegation: unknown | null;
  }[];

  histoiresImpact: {
    id: number;
    titre: string;
    nomTemoin: string;
    fonctionTemoin: string;
    recit: string;
    photoUrl: string | null;
    texteAlternatif: string | null;
  }[];
}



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
  isProvisional?: boolean;
  id: string;
  slug: string;
  title: string;
  organization: string;
  category: 'Emploi' | 'Stage' | 'Formation' | 'Bourse' | 'Appel à projets' | 'Financement' | 'Partenariat' | 'Entrepreneuriat';
  typeId: number;
  sector: string;
  region: string;
  regionId: number | null;
  deadline: string;
  summary: string;
  lienCandidature?: string | null;
  contactEmail?: string | null;
};
export interface ApiOpportunity {
  id: number;
  slug: string;
  titre: string;
  organisme: string;
  dateLimite: string | null;
  datePublication: string | null;

  type: {
    id: number;
    libelle: string;
  };

  secteur: {
    id: number;
    libelle: string;
  } | null;

  region: {
    id: number;
    libelle: string;
  } | null;

  adherent: unknown | null;
}

export interface ApiOpportunitiesResponse {
  items: ApiOpportunity[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export interface ApiOpportunityDetail extends ApiOpportunity {
  description: string;
  lienCandidature: string | null;
  contactEmail: string | null;
}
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
  downloadUrl?: string;
};
export type ApiDocument = {
  id: number;
  titre: string;
  description: string | null;
  annee: number | null;
  nomFichier: string;
  mimeType: string;
  taille: number;
  telechargements: number;
  updatedAt: string;
  categorie: {
    id: number;
    libelle: string;
  } | null;
};

export type ApiDocumentsResponse = {
  items: ApiDocument[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type MediaItem = {
  /** Donnée provisoire : affichée avec le bandeau « Prototype — à valider ». */
  isProvisional?: boolean;
  id: string;
  type: 'photo' | 'video';
  legend?: string | null;
  title: string;
  category: string;
  date: string;
  src: string;
  subtitles?: boolean;
  duration?: string;

};
export interface ApiMedia {
  id: number;
  type: 'PHOTO' | 'VIDEO';
  titre: string;
  url: string;
  miniatureUrl: string | null;
  texteAlternatif: string | null;
  legende: string | null;
  sousTitresUrl: string | null;
  duree: number | null;
}


export interface ApiMediaResponse {
  items: ApiMedia[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export interface ApiAlbum {
  id: number;
  slug: string;
  titre: string;
  description: string | null;
  couvertureUrl: string | null;
  date: string;
  _count?: {
    medias: number;
  };
}

export interface ApiAlbumDetail extends Omit<ApiAlbum, '_count'> {
  medias: ApiMedia[];
}

export type AgendaEvent = {
  id: string;
  slug: string;
  title: string;
  type: string;

  date: string;
  dateDebut: string;
  dateFin?: string | null;
  journeeEntiere: boolean;
  time: string;

  location: string;
  description: string;
  image: string | null;

  inscriptionOuverte: boolean;
  placesMax: number | null;
  inscriptionsCount: number;

  // Informations complémentaires facultatives

  contact?: string;

  isProvisional?: boolean;
};
export interface ApiAgendaEvent {
  id: number;
  slug: string;
  titre: string;
  dateDebut: string;
  dateFin: string | null;
  journeeEntiere: boolean;
  lieu: string | null;
  description: string | null;
  imageUrl: string | null;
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

export interface ApiHomeProject {
  id: number;
  slug: string;
  titre: string;
  resume: string | null;
  imageUrl: string | null;
  zone: string | null;
  dateDebut: string;
  dateFin: string | null;
  statut: string;
  misEnAvant: boolean;
  beneficiaires: string | null;
  domaine: {
    id: number;
    slug: string;
    titre: string;
    icone: string;
  } | null;
  region: {
    id: number;
    libelle: string;
  } | null;
}

export interface ApiHomeOpportunity {
  id: number;
  slug: string;
  titre: string;
  organisme: string;
  dateLimite: string | null;
  datePublication: string;
  type: {
    id: number;
    libelle: string;
  };
  secteur: {
    id: number;
    libelle: string;
  } | null;
  region: {
    id: number;
    libelle: string;
  } | null;
}

export interface ApiHomePartner {
  id: number;
  nom: string;
  sigle: string;
  logoUrl: string | null;
  siteWeb: string | null;
  pays: string;
  type: {
    id: number;
    libelle: string;
  };
}
export interface ApiConsultingExpertise {
  id: number;
  slug: string;
  titre: string;
  description: string | null;
  icone: string;
}

export interface ApiConsultingFormation {
  id: number;
  slug: string;
  titre: string;
  description: string;
  duree: string;
  publicVise: string | null;
  modalite: string;
  prix: number | null;
  dateSession: string | null;
  lieu: string | null;
  inscriptionOuverte: boolean;
  expertise: {
    slug: string;
    titre: string;
  };
}

export interface ApiConsultingCatalogue {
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
}

export interface ApiConsultingResponse {
  expertises: ApiConsultingExpertise[];
  formations: ApiConsultingFormation[];
  catalogue: ApiConsultingCatalogue | null;
}
export interface ApiHomeData {
  site: ApiSiteInfo;
  chiffres: ApiIndicator[];
  domaines: ApiDomain[];
  projetsPhares: ApiHomeProject[];
  actualites: ApiNewsItem[];
  opportunites: ApiHomeOpportunity[];
  delegations: number;
  partenaires: ApiHomePartner[];
  histoires: ApiImpactStory[];
  cabinet: {
    expertises: ApiConsultingExpertise[];
  };
}

export type Testimonial = {
  id: string;
  author: string;
  role: string;
  quote: string;
  photoUrl?: string | null;
  texteAlternatif?: string | null;
  projectTitle?: string | null;
  isProvisional?: boolean;
};
export type ApiImpactStory = {
  id: number;
  titre: string;
  nomTemoin: string;
  fonctionTemoin: string;
  recit: string;
  photoUrl: string | null;
  texteAlternatif: string | null;
  projet: {
    slug: string;
    titre: string;
  } | null;
};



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

// Utilisateur tel que le backend le renvoie après la connexion.
export interface ApiLoginUser {
  id: number;
  nom: string;
  prenoms: string;
  email: string;
  telephone: string | null;
  fonction: string | null;
  avatarUrl: string | null;
  role: string;
  roleLibelle: string;
  espace: string;
  adherentId: number | null;
  delegationId: number | null;
  derniereConnexion: string | null;
  permissions: string[] | null;
  validations: unknown[];
}

// Réponse exacte du backend pour /api/auth/login.
export interface ApiLoginResponse {
  etape: 'CONNECTE';
  accessToken: string;
  user: ApiLoginUser;
}

// Utilisateur utilisé dans le frontend.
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
  espace: string;
}

// Session utilisée par le frontend.
export interface SessionResponse {
  accessToken: string;
  expiresIn?: number;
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

export interface Option {
  id: number;
  libelle: string;
}

export interface OphPublique {
  id: number;
  denomination: string | null;
  sigle: string | null;
  logoUrl: string | null;
  ville: string | null;
  description: string | null;
  domaineZoneIntervention: string | null;
  membreHonoraire: boolean;
  dateAdhesion: string;
  region: Option | null;
  delegationsOph: {
    id: number;
    nom: string;
  }[];
  typesHandicap: Option[];
  telephone: string | null;
  email: string | null;
  adresse: string | null;
}

export interface Paginated<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
export interface PaginatedNews<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

type TypeAdherent = 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE';
export type PiecesAdhesion = Record<TypeAdherent, { libelle: string; obligatoire: boolean }[]>;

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
  /** Pièces cochées par la CAPH-CI lors de la demande de complément (renvoyées seulement en COMPLEMENT_DEMANDE). */
  complementPieces?: string[];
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
export type ApiIndicator = {
  id: number;
  code: string;
  libelle: string;
  valeur: number;
  prefixe: string | null;
  unite: string | null;
  description: string | null;
  icone: string | null;
  couleur: string | null;
  historique: {
    periode: string;
    valeur: number;
  }[];
};

export type Indicator = {
  id: string;
  code: string;
  label: string;
  value: number;
  prefix: string;
  unit: string;
  description: string;
  icon: string;
  color: string;
  history: {
    period: string;
    value: number;
  }[];
};
export type ApiSiteInfo = {
  nom: string;
  sigle: string;
  slogan: string;
  email: string;
  telephone: string | null;
  adresse: string;
  whatsapp: string | null;
  facebook: string | null;
  twitter: string | null;
  linkedin: string | null;
  youtube: string | null;
  logoUrl: string | null;
};
export type ApiPartner = {
  id: number;
  nom: string;
  sigle: string;
  logoUrl: string | null;
  siteWeb: string | null;
  pays: string;
  type: {
    id: number;
    libelle: string;
  } | null;
};
export interface ApiReferenceItem {
  id: number;
  libelle: string;
}

export interface ApiReferences {
  SECTEUR: ApiReferenceItem[];
  CATEGORIE_ACTUALITE: ApiReferenceItem[];
  REGION: ApiReferenceItem[];
  TYPE_OPPORTUNITE: ApiReferenceItem[];
  TYPE_PARTENAIRE: ApiReferenceItem[];
  TYPE_HANDICAP: ApiReferenceItem[];
  PUBLIC_CIBLE: ApiReferenceItem[];
  CATEGORIE_DOCUMENT: ApiReferenceItem[];
  TYPE_EVENEMENT: ApiReferenceItem[];
  DOMAINE_INTERVENTION: {
    id: number;
    slug: string;
    titre: string;
    icone: string;
  }[];
}
export type QuoteValues = {
  organisation: string;
  nomContact: string;
  fonction: string;
  telephone: string;
  email: string;
  expertiseId: number;
  besoin: string;
  delaiSouhaite: string;
};