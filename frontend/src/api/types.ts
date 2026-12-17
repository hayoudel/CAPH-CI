/**
 * Types des réponses de l'API CAPH-CI (/api). Les noms de champs suivent ceux de la base (français).
 * Les identifiants sont des entiers.
 */

export type Role = 'REPRESENTANT_HABILITE' | 'SECRETAIRE_GENERAL' | 'TRESORIER' | 'ADHERENT_PERSONNE_PHYSIQUE' | string;

/** Utilisateur connecté (profil renvoyé par /auth/login, /auth/refresh et /auth/me). */
export interface SessionUser {
  id: number;
  nom: string;
  prenoms: string;
  email: string;
  telephone: string | null;
  fonction: string | null;
  avatarUrl: string | null;
  role: Role;
  roleLibelle: string;
  espace: 'BACKOFFICE' | 'MEMBRES';
  adherentId: number | null;
}

export interface SessionResponse { accessToken: string; user: SessionUser }
/** Étape 2 de la connexion : un code à 6 chiffres a été envoyé par e-mail. */
export interface CodeRequis { etape: 'CODE_REQUIS'; challengeId: string; emailMasque: string; expireDans: number }
export type LoginResponse = ({ etape: 'CONNECTE' } & SessionResponse) | CodeRequis;

export interface Paginated<T> { items: T[]; meta: { page: number; limit: number; total: number; totalPages: number } }

export interface Option { id: number; libelle: string; actif?: boolean }
export interface Personne { id: number; nom: string; prenoms: string }
export interface Domaine { id: number; titre: string }
export interface AdherentRef { id: number; denomination: string | null; sigle: string | null }

/** Listes de référence (GET /public/references), par nom de liste. */
export type References = Record<string, { id: number; libelle: string }[]> & { DOMAINE_INTERVENTION?: { id: number; titre: string; slug: string }[] };

export type StatutValidation = 'BROUILLON' | 'EN_ATTENTE' | 'VALIDEE' | 'REFUSEE';
export interface PieceJointe { id: number; nomFichier: string; mimeType: string; taille: number; createdAt: string }

/** Champs communs aux contenus proposés par une OPH. */
export interface Proposition {
  id: number;
  titre: string;
  statutValidation: StatutValidation;
  motifRefus: string | null;
  soumisPar: Personne | null;
  createdAt: string;
  updatedAt: string;
}

export interface Actualite extends Proposition {
  resume: string | null; contenu: string; imageUrl: string | null; texteAlternatif: string | null;
  categorie: Option; domaine: Domaine | null; statut: string; datePublication: string | null;
  valideePar: Personne | null; valideeLe: string | null; piecesJointes: PieceJointe[];
}

export interface Projet extends Proposition {
  resume: string | null; presentation: string | null; objectifs: string | null; activites: string | null; resultats: string | null;
  beneficiaires: string | null; zone: string | null; dateDebut: string | null; dateFin: string | null; budget: number | null;
  imageUrl: string | null; statut: 'EN_PREPARATION' | 'EN_COURS' | 'TERMINE' | 'SUSPENDU'; statutPublication: string;
  domaine: Domaine | null; region: Option | null; publicCible: Option | null; validePar: Personne | null; valideLe: string | null;
  piecesJointes: PieceJointe[];
}

/** Projet publié (GET /public/projects). */
export interface ProjetPublie {
  id: number; slug: string; titre: string; resume: string | null; imageUrl: string | null; zone: string | null;
  dateDebut: string | null; dateFin: string | null; statut: Projet['statut']; domaine: Domaine | null; region: Option | null;
  adherent?: AdherentRef | null;
}

export interface Opportunite {
  id: number; titre: string; description: string; organisme: string | null; dateLimite: string | null;
  lienCandidature: string | null; contactEmail: string | null; reserveeMembres: boolean; statut: string; datePublication: string | null;
  type: Option; secteur: Option | null; region: Option | null; adherent: AdherentRef | null;
}
export interface OpportuniteProposee extends Proposition, Omit<Opportunite, 'id' | 'titre' | 'adherent'> { valideePar: Personne | null }

export interface Evenement {
  id: number; titre: string; dateDebut: string; dateFin: string | null; journeeEntiere: boolean; lieu: string | null;
  description: string | null; statut: string; type: Option; delegation: { id: number; nom: string } | null; adherent: AdherentRef | null;
}
export interface EvenementPropose extends Proposition, Omit<Evenement, 'id' | 'titre' | 'adherent'> { validePar: Personne | null }

export interface DocumentMembre {
  id: number; titre: string; description: string | null; visibilite: 'PUBLIC' | 'MEMBRES' | 'INTERNE'; nomFichier: string;
  mimeType: string; taille: number; annee: number | null; createdAt: string; updatedAt: string; categorie: Option; adherent: AdherentRef | null;
}
export interface DocumentPropose extends Proposition {
  description: string | null; visibilite: 'PUBLIC' | 'MEMBRES'; nomFichier: string; mimeType: string; taille: number;
  annee: number | null; statut: string; categorie: Option; validePar: Personne | null;
}

export type TypeRapport = 'ACTIVITE' | 'FINANCIER';
export type StatutRapport = 'SOUMIS' | 'EN_LECTURE' | 'VALIDE' | 'A_COMPLETER';
export interface Rapport {
  id: number; type: TypeRapport; titre: string; periode: string; description: string | null; nomFichier: string; mimeType: string;
  taille: number; statut: StatutRapport; commentaire: string | null; traiteLe: string | null; createdAt: string; updatedAt: string;
  soumisPar: Personne | null; traitePar: Personne | null; piecesJointes: PieceJointe[];
}

export interface Communication {
  id: number; titre: string; contenu: string; cible: 'TOUS' | 'DELEGATION' | 'ADHERENT'; publieeLe: string;
  delegation: { id: number; nom: string } | null; auteur: Personne | null; lue: boolean; lueLe: string | null;
  pieceJointe: { protegee: true } | { protegee: false; url: string } | null;
}

export interface Cotisation {
  id: number; annee: number; montant: number; statut: 'EN_ATTENTE' | 'PAYEE' | 'ANNULEE';
  moyenPaiement: string | null; referencePaiement: string | null; datePaiement: string | null;
}

// ─── Compte, OPH et équipe ───

export interface MonCompte {
  id: number; nom: string; prenoms: string; email: string; telephone: string | null; fonction: string | null; avatarUrl: string | null;
  role: Role; roleLibelle: string; statut: string; derniereConnexion: string | null;
  adherent: { id: number; numeroAdherent: string; type: 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE'; statut: string; denomination: string | null; sigle: string | null; nom: string | null; prenoms: string | null; logoUrl: string | null } | null;
}

export interface FicheOph {
  id: number; numeroAdherent: string; statut: 'ACTIF' | 'SUSPENDU' | 'RADIE'; membreHonoraire: boolean; dateAdhesion: string;
  denomination: string | null; sigle: string | null; logoUrl: string | null; siege: string | null; domaineZoneIntervention: string | null;
  numeroRecepisse: string | null; description: string | null; ville: string | null; telephone: string | null; email: string | null;
  representantNom: string | null; representantFonction: string | null; representantTelephone: string | null; representantEmail: string | null;
  publierTelephone: boolean; publierEmail: boolean; publierAdresse: boolean;
  region: Option | null; delegationsOph: { id: number; nom: string }[]; typesHandicap: { typeHandicap: Option }[];
  nombreComptes: number; peutModifier: boolean;
}

export interface Visibilite { publierTelephone: boolean; publierEmail: boolean; publierAdresse: boolean }

export interface MembreEquipe {
  id: number; nom: string; prenoms: string; email: string; telephone: string | null; fonction: string | null;
  role: Role; roleLibelle: string; statut: 'ACTIF' | 'INVITE' | 'SUSPENDU'; derniereConnexion: string | null; createdAt: string; estMoi: boolean;
}

export interface TableauDeBord {
  adherent: { id: number; numeroAdherent: string; type: 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE'; statut: string; denomination: string | null; sigle: string | null; logoUrl: string | null; nom: string | null; prenoms: string | null };
  propositions: Record<'news' | 'projects' | 'opportunities' | 'events' | 'documents', Partial<Record<StatutValidation, number>>>;
  rapports: Partial<Record<StatutRapport, number>>;
  communicationsNonLues: number;
  prochainsEvenements: (Omit<Evenement, 'delegation' | 'adherent'>)[];
  opportunitesOuvertes: (Omit<Opportunite, 'secteur' | 'region' | 'adherent'>)[];
  cotisationAnneeEnCours: { annee: number; montant: number; statut: Cotisation['statut'] } | null;
}

// ─── Site public ───

export interface OphPublique {
  id: number; denomination: string | null; sigle: string | null; logoUrl: string | null; ville: string | null; description: string | null;
  domaineZoneIntervention: string | null; membreHonoraire: boolean; dateAdhesion: string; region: Option | null;
  delegationsOph: { id: number; nom: string }[]; typesHandicap: Option[]; telephone: string | null; email: string | null; adresse: string | null;
}

export interface DelegationPublique { id: number; nom: string; commune: string | null; region?: Option | null }

export type TypeAdherent = 'PERSONNE_MORALE' | 'PERSONNE_PHYSIQUE';
export type PiecesAdhesion = Record<TypeAdherent, { libelle: string; obligatoire: boolean }[]>;
export interface SuiviDossier {
  numeroDossier: string; nature: 'PREMIERE_ADHESION' | 'RENOUVELLEMENT'; typeDemandeur: TypeAdherent; demandeur: string;
  statut: 'DEMANDE_RECUE' | 'VERIFICATION' | 'COMPLEMENT_DEMANDE' | 'VALIDATION_EN_COURS' | 'DECISION_COMMUNIQUEE'; statutLibelle: string;
  complementDemande: string | null; complementPieces?: string[]; decision: 'ACCEPTEE' | 'REFUSEE' | null; motifDecision: string | null; dateDecision: string | null;
  pieces: { typePiece: string; nomFichier: string; createdAt: string }[]; createdAt: string; updatedAt: string;
}
