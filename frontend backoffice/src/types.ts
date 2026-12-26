// Types des réponses de l'API CAPH-CI
export type ListMeta = { page: number; limit: number; total: number; totalPages: number };
export type Paginated<T> = { items: T[]; meta: ListMeta };

export type Role =
    | "ADMINISTRATEUR_GENERAL" | "DIRECTION" | "COMMUNICATION" | "PROJETS" | "CABINET_DE_CONSEIL"
    | "GESTIONNAIRE_DES_ADHESIONS" | "GESTIONNAIRE_DES_OPPORTUNITES" | "RESPONSABLE_DE_DELEGATION"
    | "REPRESENTANT_HABILITE" | "SECRETAIRE_GENERAL" | "TRESORIER" | "ADHERENT_PERSONNE_PHYSIQUE";

export type CurrentUser = {
    id: number; nom: string; prenoms: string; email: string; telephone: string | null; fonction: string | null;
    avatarUrl: string | null; role: Role; roleLibelle: string; espace: "BACKOFFICE" | "MEMBRES";
    adherentId: number | null; delegationId: number | null; derniereConnexion: string | null;
    /** Droits par module dans le back-office (null = module masqué) */
    permissions: Partial<Record<import("./constants").Module, "lecture" | "ecriture" | null>> | null;
    /** Soumissions OPH que le rôle consulte et valide */
    validations: import("./constants").ModuleSoumission[];
};

export type OptionRef = { id: number; libelle: string; actif: boolean };
export type Personne = { id: number; nom: string; prenoms: string };
export type AdherentRef = { id: number; denomination: string | null; sigle: string | null };
export type StatutPublication = "BROUILLON" | "PLANIFIEE" | "PUBLIEE" | "ARCHIVEE";
export type StatutValidation = "EN_ATTENTE" | "VALIDEE" | "REFUSEE";

export type ListeReferentiel = "REGION" | "CATEGORIE_ACTUALITE" | "TYPE_OPPORTUNITE" | "SECTEUR" | "TYPE_EVENEMENT" | "TYPE_HANDICAP" | "TYPE_PARTENAIRE" | "CATEGORIE_DOCUMENT" | "PUBLIC_CIBLE";
export type Referentiel = OptionRef & { liste: ListeReferentiel; ordre: number };
export type ListeRef = { liste: ListeReferentiel; libelle: string; module: string; actives: number; options: Referentiel[] };
export type Domaine = { id: number; slug: string; titre: string; icone: string | null; resume: string | null; contenu?: string | null; actif: boolean; ordre: number };

type Validation = {
    adherent: AdherentRef | null; adherentId: number | null; soumisPar: Personne | null;
    statutValidation: StatutValidation; motifRefus: string | null;
};

export type Actualite = Validation & {
    id: number; titre: string; slug: string; resume: string | null; contenu: string; imageUrl: string | null; texteAlternatif: string | null;
    categorie: OptionRef; categorieId: number; domaine: { id: number; titre: string; actif: boolean } | null; domaineId: number | null;
    delegation: { id: number; nom: string } | null; projet: { id: number; titre: string } | null;
    statut: StatutPublication; datePublication: string | null; datePlanifiee: string | null; misEnAvant: boolean; vues: number;
    valideePar: Personne | null; valideeLe: string | null; createdAt: string; updatedAt: string;
};

export type TypePublicite = "IMAGE_TEXTE" | "IMAGE_SEULE";
export type Publicite = {
    id: number; titre: string; type: TypePublicite; imageUrl: string; texteAlternatif: string; texte: string | null;
    lienUrl: string | null; libelleLien: string | null; statut: StatutPublication; dateDebut: string | null; dateFin: string | null;
    ordre: number; createdAt: string; updatedAt: string;
};

export type StatutProjet = "EN_PREPARATION" | "EN_COURS" | "TERMINE" | "SUSPENDU";
export type Projet = Validation & {
    id: number; titre: string; slug: string; resume: string | null; presentation: string | null; objectifs: string | null; activites: string | null;
    resultats: string | null; beneficiaires: string | null; zone: string | null; dateDebut: string | null; dateFin: string | null; budget: number | null;
    imageUrl: string | null; statut: StatutProjet; statutPublication: StatutPublication; misEnAvant: boolean;
    domaine: { id: number; titre: string; actif: boolean } | null; domaineId: number | null; region: OptionRef | null; regionId: number | null;
    publicCible: OptionRef | null; publicCibleId: number | null;
    partenaires: { partenaireId: number; role: string | null; partenaire: { id: number; nom: string; sigle: string | null; logoUrl: string | null } }[];
    validePar: Personne | null; valideLe: string | null; createdAt: string; updatedAt: string;
};

export type Opportunite = Validation & {
    id: number; titre: string; slug: string; type: OptionRef; typeId: number; secteur: OptionRef | null; secteurId: number | null;
    region: OptionRef | null; regionId: number | null; organisme: string | null; dateLimite: string | null; description: string;
    lienCandidature: string | null; contactEmail: string | null; reserveeMembres: boolean; statut: StatutPublication;
    datePublication: string | null; valideePar: Personne | null; createdAt: string; updatedAt: string;
};

export type Evenement = Validation & {
    id: number; titre: string; slug: string; type: OptionRef; typeId: number; dateDebut: string; dateFin: string | null; journeeEntiere: boolean;
    lieu: string | null; description: string | null; imageUrl: string | null; contact?: string | null; delegation: { id: number; nom: string } | null; delegationId: number | null;
    inscriptionOuverte: boolean; placesMax: number | null; statut: StatutPublication; validePar: Personne | null;
    _count?: { inscriptions: number }; createdAt: string;
};

/** Pièce jointe d'une proposition ou d'un rapport (le fichier se télécharge par une route protégée). */
export type PieceJointe = { id: number; nomFichier: string; mimeType: string; taille: number; createdAt: string };

/** Document proposé par une OPH (Espace membres → Documents). */
export type DocumentSoumis = Validation & {
    id: number; titre: string; description: string | null; categorie: OptionRef; visibilite: Visibilite; nomFichier: string; mimeType: string;
    taille: number; annee: number | null; statut: StatutPublication; validePar: Personne | null; createdAt: string; updatedAt: string;
};

export type Soumission = (Actualite | Projet | Opportunite | Evenement | DocumentSoumis) & { titre: string; piecesJointes?: PieceJointe[] };

// ─── Rapports des OPH ───
export type TypeRapport = "ACTIVITE" | "FINANCIER";
export type StatutRapport = "SOUMIS" | "EN_LECTURE" | "VALIDE" | "A_COMPLETER";
export type Rapport = {
    id: number; type: TypeRapport; titre: string; periode: string; description: string | null; nomFichier: string; mimeType: string; taille: number;
    statut: StatutRapport; commentaire: string | null; traiteLe: string | null; createdAt: string; updatedAt: string;
    adherent: AdherentRef & { delegationsOph: { id: number; nom: string }[] };
    soumisPar: Personne | null; traitePar: Personne | null; piecesJointes: PieceJointe[];
};

// ─── Communications internes (espace membres) ───
export type CibleCommunication = "TOUS" | "DELEGATION" | "ADHERENT";
export type Communication = {
    id: number; titre: string; contenu: string; cible: CibleCommunication; delegationId: number | null; adherentId: number | null;
    delegation: { id: number; nom: string } | null; adherent: AdherentRef | null; adherents?: { adherent: AdherentRef }[]; pieceJointeUrl: string | null; publieeLe: string;
    archiveeLe: string | null; auteur: Personne | null; createdAt: string; updatedAt: string; _count: { lectures: number };
};
export type CommunicationDetail = Communication & {
    suivi: { destinataires: number; lus: number; nonLus: number; comptes: (Personne & { role: Role; adherent: AdherentRef | null; lueLe: string | null })[] };
};

export type OphCarte = {
    id: number; denomination: string | null; sigle: string | null; logoUrl: string | null; ville: string | null; statut: string;
    region: OptionRef | null; enAttente: Partial<Record<import("./constants").ModuleSoumission | "rapports", number>>; totalEnAttente: number;
};

export type FicheOph = {
    id: number; numeroAdherent: string; statut: "ACTIF" | "SUSPENDU" | "RADIE"; membreHonoraire: boolean; dateAdhesion: string;
    denomination: string | null; sigle: string | null; logoUrl: string | null; siege: string | null; domaineZoneIntervention: string | null;
    numeroRecepisse: string | null; description: string | null; ville: string | null; telephone: string | null; email: string | null;
    representantNom: string | null; representantFonction: string | null; representantTelephone: string | null; representantEmail: string | null;
    publierTelephone: boolean; publierEmail: boolean; publierAdresse: boolean;
    region: OptionRef | null; delegationsOph: { id: number; nom: string }[]; typesHandicap: { typeHandicap: OptionRef }[];
};

export type Delegation = {
    id: number; nom: string; region: OptionRef | null; regionId: number | null; commune: string | null; responsableNom: string | null;
    telephone: string | null; email: string | null; adresse: string | null; latitude: string | null; longitude: string | null;
    description: string | null; statut: "ACTIVE" | "EN_CREATION" | "INACTIVE";
    /** OPH à laquelle appartient la délégation */
    ophId: number | null; oph: AdherentRef | null;
    users?: { id: number; nom: string; prenoms: string; email: string; telephone: string | null }[];
};

export type Partenaire = {
    id: number; nom: string; sigle: string | null; type: OptionRef | null; typeId: number | null; pays: string | null; logoUrl: string | null;
    siteWeb: string | null; description: string | null; dateDebut: string | null; dateFin: string | null; visibleAccueil: boolean; actif: boolean; ordre: number; _count: { projets: number };
};

export type Visibilite = "PUBLIC" | "MEMBRES" | "INTERNE";
export type DocumentItem = {
    id: number; titre: string; description: string | null; categorie: OptionRef; categorieId: number; visibilite: Visibilite;
    statut: StatutPublication; fichierUrl: string; nomFichier: string; mimeType: string; taille: number; annee: number | null;
    projet: { id: number; titre: string } | null; delegation: { id: number; nom: string } | null; auteur: Personne | null;
    telechargements: number; createdAt: string; updatedAt: string;
};

export type Media = {
    id: number; type: "PHOTO" | "VIDEO"; titre: string; url: string; miniatureUrl: string | null; texteAlternatif: string; legende: string | null;
    sousTitresUrl: string | null; duree: number | null; mimeType: string; taille: number; albumId: number | null;
    album: { id: number; titre: string } | null; projet: { id: number; titre: string } | null; auteur: Personne | null; createdAt: string;
};
export type Album = {
    id: number; titre: string; slug: string; description: string | null; couvertureUrl: string | null; date: string | null;
    statut: StatutPublication; projet: { id: number; titre: string } | null; _count: { medias: number };
};

export type Indicateur = {
    id: number; code: string; libelle: string; valeur: number; prefixe: string | null; unite: string | null; description: string | null;
    icone: string | null; couleur: string | null; public: boolean; ordre: number;
    historique: { id: number; valeur: number; periode: string; source: string | null; createdAt: string }[];
};

export type StatutDemandeAdhesion = "DEMANDE_RECUE" | "VERIFICATION" | "COMPLEMENT_DEMANDE" | "VALIDATION_EN_COURS" | "DECISION_COMMUNIQUEE";
export type DemandeAdhesionResume = {
    id: number; numeroDossier: string; nature: "PREMIERE_ADHESION" | "RENOUVELLEMENT"; typeDemandeur: "PERSONNE_MORALE" | "PERSONNE_PHYSIQUE";
    membreHonoraire: boolean; statut: StatutDemandeAdhesion; decision: "ACCEPTEE" | "REFUSEE" | null; nomDemandeur: string;
    telephone: string; email: string | null; createdAt: string; updatedAt: string; complementRecuLe?: string | null;
    delegationSollicitee: { id: number; nom: string } | null; traiteePar: Personne | null;
};
export type DemandeAdhesion = DemandeAdhesionResume & {
    motifDecision: string | null; complementDemande: string | null; complementPieces?: string[]; dateDecision: string | null; motifDerogation: string | null;
    delegationDerogatoire: { id: number; nom: string } | null;
    denomination: string | null; siege: string | null; domaineZoneIntervention: string | null; numeroRecepisse: string | null;
    representantNom: string | null; representantFonction: string | null; representantTelephone: string | null; representantEmail: string | null;
    secretaireNom: string | null; secretaireTelephone: string | null; secretaireEmail: string | null;
    tresorierNom: string | null; tresorierTelephone: string | null; tresorierEmail: string | null;
    nom: string | null; prenoms: string | null; dateNaissance: string | null; lieuNaissance: string | null; pays: string | null; ville: string | null;
    commune: string | null; quartier: string | null; profession: string | null; categoriePersonne: string | null; categoriePrecision: string | null;
    typeHandicap: OptionRef | null; besoinsAmenagement: string | null; tuteurNom: string | null; tuteurContact: string | null;
    pieces: { id: number; typePiece: string; nomFichier: string; taille: number; mimeType?: string | null }[];
    adherent: { id: number; numeroAdherent: string } | null;
};

export type StatutTraitement = "NOUVELLE" | "EN_TRAITEMENT" | "TRAITEE" | "ARCHIVEE";
export type DemandePartenariat = {
    id: number; organisation: string; responsable: string; fonction: string | null; telephone: string; email: string;
    domainePartenariat: string; typeCollaboration: string; message: string; statut: StatutTraitement; noteInterne: string | null;
    traiteePar: Personne | null; createdAt: string;
};
export type Inscription = {
    id: number; nomPrenoms: string; email: string; telephone: string | null; organisation: string | null; besoinsAccessibilite: string | null;
    statut: StatutTraitement; createdAt: string;
    evenement: { id: number; titre: string; dateDebut: string } | null; formation: { id: number; titre: string; dateSession: string | null } | null;
};

export type Utilisateur = {
    id: number; nom: string; prenoms: string; email: string; telephone: string | null; fonction: string | null; role: Role; roleLibelle: string;
    statut: "ACTIF" | "INVITE" | "SUSPENDU"; derniereConnexion: string | null; createdAt: string;
    adherent: { id: number; denomination: string | null; sigle: string | null; nom: string | null; prenoms: string | null; type: string } | null;
    delegation: { id: number; nom: string } | null;
};
export type RoleInfo = { value: Role; label: string; description: string; espace: "personnel" | "membres" };

export type EntreeJournal = { id: number; horodatage: string; userId: number | null; utilisateurNom: string; module: string; action: string };

export type FichierEnvoye = { url: string; nomFichier: string; mimeType: string; taille: number };

// ─── Cabinet de conseil ───
export type CabinetService = { id: number; slug: string; titre: string; description: string | null; icone: string | null; ordre: number; actif: boolean; _count: { formations: number; devis: number } };
export type CabinetFormation = {
    id: number; slug: string; titre: string; expertiseId: number | null; expertise: { id: number; titre: string } | null; description: string | null;
    duree: string | null; publicVise: string | null; modalite: string | null; prix: number | null; dateSession: string | null; lieu: string | null;
    inscriptionOuverte: boolean; placesMax: number | null; statut: StatutPublication; createdAt: string; updatedAt: string; _count: { inscriptions: number };
};
export type StatutDevis = "NOUVELLE" | "EN_ETUDE" | "DEVIS_ENVOYE" | "ACCEPTE" | "REFUSE";
export type DemandeDevis = {
    id: number; reference: string; organisation: string; nomContact: string; fonction: string | null; telephone: string; email: string;
    expertiseId: number | null; expertise: { id: number; titre: string } | null; besoin: string; delaiSouhaite: string | null; statut: StatutDevis;
    noteInterne: string | null; traiteePar: { id: number; nom: string; prenoms: string } | null; createdAt: string; updatedAt: string;
};
export type CabinetInfos = { presentation?: string; mission?: string; adresse?: string; telephone?: string; email?: string | null; horaires?: string; imageUrl?: string | null; siteWeb?: string | null };
