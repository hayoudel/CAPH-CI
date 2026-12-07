-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMINISTRATEUR_GENERAL', 'DIRECTION', 'COMMUNICATION', 'PROJETS', 'CABINET_DE_CONSEIL', 'GESTIONNAIRE_DES_ADHESIONS', 'GESTIONNAIRE_DES_OPPORTUNITES', 'RESPONSABLE_DE_DELEGATION', 'REPRESENTANT_HABILITE', 'SECRETAIRE_GENERAL', 'TRESORIER', 'ADHERENT_PERSONNE_PHYSIQUE');

-- CreateEnum
CREATE TYPE "StatutCompte" AS ENUM ('ACTIF', 'INVITE', 'SUSPENDU');

-- CreateEnum
CREATE TYPE "TypeAdherent" AS ENUM ('PERSONNE_MORALE', 'PERSONNE_PHYSIQUE');

-- CreateEnum
CREATE TYPE "StatutAdherent" AS ENUM ('ACTIF', 'SUSPENDU', 'RADIE');

-- CreateEnum
CREATE TYPE "NatureDemande" AS ENUM ('PREMIERE_ADHESION', 'RENOUVELLEMENT');

-- CreateEnum
CREATE TYPE "StatutDemandeAdhesion" AS ENUM ('DEMANDE_RECUE', 'VERIFICATION', 'COMPLEMENT_DEMANDE', 'VALIDATION_EN_COURS', 'DECISION_COMMUNIQUEE');

-- CreateEnum
CREATE TYPE "DecisionAdhesion" AS ENUM ('ACCEPTEE', 'REFUSEE');

-- CreateEnum
CREATE TYPE "CategoriePersonne" AS ENUM ('PERSONNE_HANDICAPEE', 'PARENT_TUTEUR_REPRESENTANT', 'ENGAGEMENT_RECONNU');

-- CreateEnum
CREATE TYPE "StatutCotisation" AS ENUM ('EN_ATTENTE', 'PAYEE', 'ANNULEE');

-- CreateEnum
CREATE TYPE "MoyenPaiement" AS ENUM ('MOBILE_MONEY', 'CARTE_BANCAIRE', 'VIREMENT_BANCAIRE', 'PAIEMENT_INTERNATIONAL', 'ESPECES');

-- CreateEnum
CREATE TYPE "StatutPublication" AS ENUM ('BROUILLON', 'PLANIFIEE', 'PUBLIEE', 'ARCHIVEE');

-- CreateEnum
CREATE TYPE "StatutValidation" AS ENUM ('EN_ATTENTE', 'VALIDEE', 'REFUSEE');

-- CreateEnum
CREATE TYPE "StatutProjet" AS ENUM ('EN_PREPARATION', 'EN_COURS', 'TERMINE', 'SUSPENDU');

-- CreateEnum
CREATE TYPE "StatutDelegation" AS ENUM ('ACTIVE', 'EN_CREATION', 'INACTIVE');

-- CreateEnum
CREATE TYPE "Visibilite" AS ENUM ('PUBLIC', 'MEMBRES', 'INTERNE');

-- CreateEnum
CREATE TYPE "TypeMedia" AS ENUM ('PHOTO', 'VIDEO');

-- CreateEnum
CREATE TYPE "StatutTraitement" AS ENUM ('NOUVELLE', 'EN_TRAITEMENT', 'TRAITEE', 'ARCHIVEE');

-- CreateEnum
CREATE TYPE "StatutDevis" AS ENUM ('NOUVELLE', 'EN_ETUDE', 'DEVIS_ENVOYE', 'ACCEPTE', 'REFUSE');

-- CreateEnum
CREATE TYPE "FormeDon" AS ENUM ('DON_PONCTUEL', 'DON_REGULIER', 'SOUTIEN_PROJET', 'SOUTIEN_FORMATION', 'SOUTIEN_ACTION_EDUCATIVE', 'SOUTIEN_ACCESSIBILITE', 'DON_EN_NATURE');

-- CreateEnum
CREATE TYPE "StatutDon" AS ENUM ('EN_ATTENTE', 'CONFIRME', 'ECHOUE', 'ANNULE');

-- CreateEnum
CREATE TYPE "TypeRapport" AS ENUM ('ACTIVITE', 'FINANCIER');

-- CreateEnum
CREATE TYPE "StatutRapport" AS ENUM ('SOUMIS', 'EN_LECTURE', 'VALIDE', 'A_COMPLETER');

-- CreateEnum
CREATE TYPE "CibleCommunication" AS ENUM ('TOUS', 'DELEGATION', 'ADHERENT');

-- CreateEnum
CREATE TYPE "ListeReferentiel" AS ENUM ('REGION', 'CATEGORIE_ACTUALITE', 'TYPE_OPPORTUNITE', 'SECTEUR', 'TYPE_EVENEMENT', 'TYPE_HANDICAP', 'TYPE_PARTENAIRE', 'CATEGORIE_DOCUMENT', 'PUBLIC_CIBLE');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenoms" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "fonction" TEXT,
    "motDePasse" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "statut" "StatutCompte" NOT NULL DEFAULT 'ACTIF',
    "avatarUrl" TEXT,
    "adherentId" INTEGER,
    "delegationId" INTEGER,
    "derniereConnexion" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ipAddress" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_token" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "two_factor_code" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "tentatives" INTEGER NOT NULL DEFAULT 0,
    "usedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "two_factor_code_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "domaine_intervention" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "icone" TEXT,
    "resume" TEXT,
    "contenu" TEXT,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "domaine_intervention_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicateur" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "valeur" DECIMAL(14,2) NOT NULL,
    "prefixe" TEXT,
    "unite" TEXT,
    "description" TEXT,
    "icone" TEXT,
    "couleur" TEXT,
    "public" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "indicateur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicateur_valeur" (
    "id" SERIAL NOT NULL,
    "indicateurId" INTEGER NOT NULL,
    "valeur" DECIMAL(14,2) NOT NULL,
    "periode" TEXT NOT NULL,
    "source" TEXT,
    "saisiParId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "indicateur_valeur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delegation" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "regionId" INTEGER,
    "commune" TEXT,
    "responsableNom" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "adresse" TEXT,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "description" TEXT,
    "statut" "StatutDelegation" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delegation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adherent" (
    "id" SERIAL NOT NULL,
    "numeroAdherent" TEXT NOT NULL,
    "type" "TypeAdherent" NOT NULL,
    "statut" "StatutAdherent" NOT NULL DEFAULT 'ACTIF',
    "membreHonoraire" BOOLEAN NOT NULL DEFAULT false,
    "dateAdhesion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "delegationId" INTEGER,
    "regionId" INTEGER,
    "ville" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "denomination" TEXT,
    "sigle" TEXT,
    "logoUrl" TEXT,
    "siege" TEXT,
    "domaineZoneIntervention" TEXT,
    "numeroRecepisse" TEXT,
    "description" TEXT,
    "representantNom" TEXT,
    "representantFonction" TEXT,
    "representantTelephone" TEXT,
    "representantEmail" TEXT,
    "publierTelephone" BOOLEAN NOT NULL DEFAULT false,
    "publierEmail" BOOLEAN NOT NULL DEFAULT false,
    "publierAdresse" BOOLEAN NOT NULL DEFAULT false,
    "nom" TEXT,
    "prenoms" TEXT,
    "dateNaissance" DATE,
    "lieuNaissance" TEXT,
    "pays" TEXT,
    "commune" TEXT,
    "quartier" TEXT,
    "profession" TEXT,
    "categoriePersonne" "CategoriePersonne",
    "categoriePrecision" TEXT,
    "besoinsAmenagement" TEXT,
    "tuteurNom" TEXT,
    "tuteurContact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "adherent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adherent_type_handicap" (
    "adherentId" INTEGER NOT NULL,
    "typeHandicapId" INTEGER NOT NULL,

    CONSTRAINT "adherent_type_handicap_pkey" PRIMARY KEY ("adherentId","typeHandicapId")
);

-- CreateTable
CREATE TABLE "demande_adhesion" (
    "id" SERIAL NOT NULL,
    "numeroDossier" TEXT NOT NULL,
    "nature" "NatureDemande" NOT NULL DEFAULT 'PREMIERE_ADHESION',
    "typeDemandeur" "TypeAdherent" NOT NULL,
    "membreHonoraire" BOOLEAN NOT NULL DEFAULT false,
    "statut" "StatutDemandeAdhesion" NOT NULL DEFAULT 'DEMANDE_RECUE',
    "decision" "DecisionAdhesion",
    "motifDecision" TEXT,
    "complementDemande" TEXT,
    "dateDecision" TIMESTAMP(3),
    "adherentId" INTEGER,
    "telephone" TEXT NOT NULL,
    "email" TEXT,
    "delegationSolliciteeId" INTEGER,
    "delegationDerogatoireId" INTEGER,
    "motifDerogation" TEXT,
    "denomination" TEXT,
    "siege" TEXT,
    "domaineZoneIntervention" TEXT,
    "numeroRecepisse" TEXT,
    "representantNom" TEXT,
    "representantFonction" TEXT,
    "representantTelephone" TEXT,
    "representantEmail" TEXT,
    "secretaireNom" TEXT,
    "secretaireTelephone" TEXT,
    "secretaireEmail" TEXT,
    "tresorierNom" TEXT,
    "tresorierTelephone" TEXT,
    "tresorierEmail" TEXT,
    "nom" TEXT,
    "prenoms" TEXT,
    "dateNaissance" DATE,
    "lieuNaissance" TEXT,
    "pays" TEXT,
    "ville" TEXT,
    "commune" TEXT,
    "quartier" TEXT,
    "profession" TEXT,
    "categoriePersonne" "CategoriePersonne",
    "categoriePrecision" TEXT,
    "typeHandicapId" INTEGER,
    "besoinsAmenagement" TEXT,
    "tuteurNom" TEXT,
    "tuteurContact" TEXT,
    "traiteeParId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "demande_adhesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demande_adhesion_piece" (
    "id" SERIAL NOT NULL,
    "demandeId" INTEGER NOT NULL,
    "typePiece" TEXT NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "fichierUrl" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demande_adhesion_piece_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cotisation" (
    "id" SERIAL NOT NULL,
    "adherentId" INTEGER NOT NULL,
    "annee" INTEGER NOT NULL,
    "montant" INTEGER NOT NULL,
    "statut" "StatutCotisation" NOT NULL DEFAULT 'EN_ATTENTE',
    "moyenPaiement" "MoyenPaiement",
    "referencePaiement" TEXT,
    "datePaiement" TIMESTAMP(3),
    "saisieParId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cotisation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actualite" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "resume" TEXT,
    "contenu" TEXT NOT NULL,
    "imageUrl" TEXT,
    "texteAlternatif" TEXT,
    "categorieId" INTEGER NOT NULL,
    "domaineId" INTEGER,
    "delegationId" INTEGER,
    "projetId" INTEGER,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "datePublication" TIMESTAMP(3),
    "datePlanifiee" TIMESTAMP(3),
    "misEnAvant" BOOLEAN NOT NULL DEFAULT false,
    "vues" INTEGER NOT NULL DEFAULT 0,
    "adherentId" INTEGER,
    "soumisParId" INTEGER,
    "statutValidation" "StatutValidation" NOT NULL DEFAULT 'VALIDEE',
    "valideeParId" INTEGER,
    "valideeLe" TIMESTAMP(3),
    "motifRefus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "actualite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projet" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "resume" TEXT,
    "presentation" TEXT,
    "objectifs" TEXT,
    "activites" TEXT,
    "resultats" TEXT,
    "beneficiaires" TEXT,
    "publicCibleId" INTEGER,
    "domaineId" INTEGER,
    "regionId" INTEGER,
    "zone" TEXT,
    "dateDebut" DATE,
    "dateFin" DATE,
    "budget" BIGINT,
    "imageUrl" TEXT,
    "statut" "StatutProjet" NOT NULL DEFAULT 'EN_PREPARATION',
    "statutPublication" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "misEnAvant" BOOLEAN NOT NULL DEFAULT false,
    "adherentId" INTEGER,
    "soumisParId" INTEGER,
    "statutValidation" "StatutValidation" NOT NULL DEFAULT 'VALIDEE',
    "valideParId" INTEGER,
    "valideLe" TIMESTAMP(3),
    "motifRefus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "projet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projet_partenaire" (
    "projetId" INTEGER NOT NULL,
    "partenaireId" INTEGER NOT NULL,
    "role" TEXT,

    CONSTRAINT "projet_partenaire_pkey" PRIMARY KEY ("projetId","partenaireId")
);

-- CreateTable
CREATE TABLE "opportunite" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "typeId" INTEGER NOT NULL,
    "secteurId" INTEGER,
    "regionId" INTEGER,
    "organisme" TEXT,
    "dateLimite" TIMESTAMP(3),
    "description" TEXT NOT NULL,
    "lienCandidature" TEXT,
    "contactEmail" TEXT,
    "reserveeMembres" BOOLEAN NOT NULL DEFAULT false,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "datePublication" TIMESTAMP(3),
    "adherentId" INTEGER,
    "soumisParId" INTEGER,
    "statutValidation" "StatutValidation" NOT NULL DEFAULT 'VALIDEE',
    "valideeParId" INTEGER,
    "valideeLe" TIMESTAMP(3),
    "motifRefus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evenement" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "typeId" INTEGER NOT NULL,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3),
    "journeeEntiere" BOOLEAN NOT NULL DEFAULT false,
    "lieu" TEXT,
    "description" TEXT,
    "delegationId" INTEGER,
    "inscriptionOuverte" BOOLEAN NOT NULL DEFAULT false,
    "placesMax" INTEGER,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "adherentId" INTEGER,
    "soumisParId" INTEGER,
    "statutValidation" "StatutValidation" NOT NULL DEFAULT 'VALIDEE',
    "valideParId" INTEGER,
    "valideLe" TIMESTAMP(3),
    "motifRefus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "evenement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "histoire_impact" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "nomTemoin" TEXT NOT NULL,
    "fonctionTemoin" TEXT,
    "recit" TEXT NOT NULL,
    "photoUrl" TEXT,
    "texteAlternatif" TEXT,
    "projetId" INTEGER,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "histoire_impact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partenaire" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "sigle" TEXT,
    "typeId" INTEGER NOT NULL,
    "pays" TEXT,
    "logoUrl" TEXT,
    "siteWeb" TEXT,
    "description" TEXT,
    "visibleAccueil" BOOLEAN NOT NULL DEFAULT true,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partenaire_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "categorieId" INTEGER NOT NULL,
    "visibilite" "Visibilite" NOT NULL DEFAULT 'PUBLIC',
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "fichierUrl" TEXT NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "annee" INTEGER,
    "projetId" INTEGER,
    "delegationId" INTEGER,
    "telechargements" INTEGER NOT NULL DEFAULT 0,
    "auteurId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "album" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "couvertureUrl" TEXT,
    "date" DATE,
    "projetId" INTEGER,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "album_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" SERIAL NOT NULL,
    "type" "TypeMedia" NOT NULL,
    "titre" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "miniatureUrl" TEXT,
    "texteAlternatif" TEXT NOT NULL,
    "legende" TEXT,
    "sousTitresUrl" TEXT,
    "duree" INTEGER,
    "mimeType" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "albumId" INTEGER,
    "projetId" INTEGER,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "auteurId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cabinet_expertise" (
    "id" SERIAL NOT NULL,
    "slug" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "icone" TEXT,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cabinet_expertise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cabinet_formation" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "expertiseId" INTEGER,
    "description" TEXT,
    "duree" TEXT,
    "publicVise" TEXT,
    "modalite" TEXT,
    "prix" INTEGER,
    "dateSession" TIMESTAMP(3),
    "lieu" TEXT,
    "inscriptionOuverte" BOOLEAN NOT NULL DEFAULT false,
    "placesMax" INTEGER,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cabinet_formation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demande_devis" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "organisation" TEXT NOT NULL,
    "nomContact" TEXT NOT NULL,
    "fonction" TEXT,
    "telephone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "expertiseId" INTEGER,
    "besoin" TEXT NOT NULL,
    "delaiSouhaite" TEXT,
    "statut" "StatutDevis" NOT NULL DEFAULT 'NOUVELLE',
    "noteInterne" TEXT,
    "traiteeParId" INTEGER,
    "accuseEnvoyeLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "demande_devis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_contact" (
    "id" SERIAL NOT NULL,
    "nomPrenoms" TEXT NOT NULL,
    "organisation" TEXT,
    "telephone" TEXT,
    "email" TEXT NOT NULL,
    "objet" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "statut" "StatutTraitement" NOT NULL DEFAULT 'NOUVELLE',
    "noteInterne" TEXT,
    "traiteParId" INTEGER,
    "accuseEnvoyeLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "message_contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demande_partenariat" (
    "id" SERIAL NOT NULL,
    "organisation" TEXT NOT NULL,
    "responsable" TEXT NOT NULL,
    "fonction" TEXT,
    "telephone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "domainePartenariat" TEXT NOT NULL,
    "typeCollaboration" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "statut" "StatutTraitement" NOT NULL DEFAULT 'NOUVELLE',
    "noteInterne" TEXT,
    "traiteeParId" INTEGER,
    "accuseEnvoyeLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "demande_partenariat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inscription" (
    "id" SERIAL NOT NULL,
    "nomPrenoms" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "organisation" TEXT,
    "besoinsAccessibilite" TEXT,
    "evenementId" INTEGER,
    "formationId" INTEGER,
    "statut" "StatutTraitement" NOT NULL DEFAULT 'NOUVELLE',
    "accuseEnvoyeLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "don" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "donateurNom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT,
    "organisation" TEXT,
    "anonyme" BOOLEAN NOT NULL DEFAULT false,
    "forme" "FormeDon" NOT NULL,
    "montant" INTEGER,
    "descriptionNature" TEXT,
    "moyenPaiement" "MoyenPaiement",
    "statut" "StatutDon" NOT NULL DEFAULT 'EN_ATTENTE',
    "referenceTransaction" TEXT,
    "projetId" INTEGER,
    "confirmationEnvoyeeLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "don_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rapport" (
    "id" SERIAL NOT NULL,
    "adherentId" INTEGER NOT NULL,
    "type" "TypeRapport" NOT NULL,
    "titre" TEXT NOT NULL,
    "periode" TEXT NOT NULL,
    "description" TEXT,
    "fichierUrl" TEXT NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "statut" "StatutRapport" NOT NULL DEFAULT 'SOUMIS',
    "commentaire" TEXT,
    "soumisParId" INTEGER,
    "traiteParId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rapport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_interne" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "cible" "CibleCommunication" NOT NULL DEFAULT 'TOUS',
    "delegationId" INTEGER,
    "adherentId" INTEGER,
    "pieceJointeUrl" TEXT,
    "publieeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "auteurId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_interne_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referentiel" (
    "id" SERIAL NOT NULL,
    "liste" "ListeReferentiel" NOT NULL,
    "libelle" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referentiel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_activite" (
    "id" SERIAL NOT NULL,
    "horodatage" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" INTEGER,
    "utilisateurNom" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "elementId" TEXT,
    "details" TEXT,

    CONSTRAINT "journal_activite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametre" (
    "cle" TEXT NOT NULL,
    "valeur" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parametre_pkey" PRIMARY KEY ("cle")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_adherentId_idx" ON "users"("adherentId");

-- CreateIndex
CREATE UNIQUE INDEX "session_refreshTokenHash_key" ON "session"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "session_userId_idx" ON "session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_token_tokenHash_key" ON "password_reset_token"("tokenHash");

-- CreateIndex
CREATE INDEX "password_reset_token_userId_idx" ON "password_reset_token"("userId");

-- CreateIndex
CREATE INDEX "two_factor_code_userId_idx" ON "two_factor_code"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "domaine_intervention_slug_key" ON "domaine_intervention"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "domaine_intervention_titre_key" ON "domaine_intervention"("titre");

-- CreateIndex
CREATE UNIQUE INDEX "indicateur_code_key" ON "indicateur"("code");

-- CreateIndex
CREATE UNIQUE INDEX "indicateur_libelle_key" ON "indicateur"("libelle");

-- CreateIndex
CREATE INDEX "indicateur_valeur_indicateurId_idx" ON "indicateur_valeur"("indicateurId");

-- CreateIndex
CREATE UNIQUE INDEX "delegation_nom_key" ON "delegation"("nom");

-- CreateIndex
CREATE UNIQUE INDEX "adherent_numeroAdherent_key" ON "adherent"("numeroAdherent");

-- CreateIndex
CREATE INDEX "adherent_type_statut_idx" ON "adherent"("type", "statut");

-- CreateIndex
CREATE UNIQUE INDEX "demande_adhesion_numeroDossier_key" ON "demande_adhesion"("numeroDossier");

-- CreateIndex
CREATE INDEX "demande_adhesion_statut_idx" ON "demande_adhesion"("statut");

-- CreateIndex
CREATE INDEX "demande_adhesion_piece_demandeId_idx" ON "demande_adhesion_piece"("demandeId");

-- CreateIndex
CREATE UNIQUE INDEX "cotisation_adherentId_annee_key" ON "cotisation"("adherentId", "annee");

-- CreateIndex
CREATE UNIQUE INDEX "actualite_slug_key" ON "actualite"("slug");

-- CreateIndex
CREATE INDEX "actualite_statut_datePublication_idx" ON "actualite"("statut", "datePublication");

-- CreateIndex
CREATE INDEX "actualite_adherentId_statutValidation_idx" ON "actualite"("adherentId", "statutValidation");

-- CreateIndex
CREATE UNIQUE INDEX "projet_slug_key" ON "projet"("slug");

-- CreateIndex
CREATE INDEX "projet_statutPublication_idx" ON "projet"("statutPublication");

-- CreateIndex
CREATE INDEX "projet_adherentId_statutValidation_idx" ON "projet"("adherentId", "statutValidation");

-- CreateIndex
CREATE UNIQUE INDEX "opportunite_slug_key" ON "opportunite"("slug");

-- CreateIndex
CREATE INDEX "opportunite_statut_dateLimite_idx" ON "opportunite"("statut", "dateLimite");

-- CreateIndex
CREATE INDEX "opportunite_adherentId_statutValidation_idx" ON "opportunite"("adherentId", "statutValidation");

-- CreateIndex
CREATE UNIQUE INDEX "evenement_slug_key" ON "evenement"("slug");

-- CreateIndex
CREATE INDEX "evenement_dateDebut_idx" ON "evenement"("dateDebut");

-- CreateIndex
CREATE INDEX "evenement_adherentId_statutValidation_idx" ON "evenement"("adherentId", "statutValidation");

-- CreateIndex
CREATE INDEX "document_visibilite_statut_idx" ON "document"("visibilite", "statut");

-- CreateIndex
CREATE UNIQUE INDEX "album_slug_key" ON "album"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "cabinet_expertise_slug_key" ON "cabinet_expertise"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "cabinet_expertise_titre_key" ON "cabinet_expertise"("titre");

-- CreateIndex
CREATE UNIQUE INDEX "cabinet_formation_slug_key" ON "cabinet_formation"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "demande_devis_reference_key" ON "demande_devis"("reference");

-- CreateIndex
CREATE INDEX "inscription_evenementId_idx" ON "inscription"("evenementId");

-- CreateIndex
CREATE INDEX "inscription_formationId_idx" ON "inscription"("formationId");

-- CreateIndex
CREATE UNIQUE INDEX "don_reference_key" ON "don"("reference");

-- CreateIndex
CREATE INDEX "don_statut_idx" ON "don"("statut");

-- CreateIndex
CREATE INDEX "rapport_adherentId_idx" ON "rapport"("adherentId");

-- CreateIndex
CREATE INDEX "referentiel_liste_actif_idx" ON "referentiel"("liste", "actif");

-- CreateIndex
CREATE UNIQUE INDEX "referentiel_liste_libelle_key" ON "referentiel"("liste", "libelle");

-- CreateIndex
CREATE INDEX "journal_activite_horodatage_idx" ON "journal_activite"("horodatage");

-- CreateIndex
CREATE INDEX "journal_activite_module_idx" ON "journal_activite"("module");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_token" ADD CONSTRAINT "password_reset_token_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "two_factor_code" ADD CONSTRAINT "two_factor_code_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicateur_valeur" ADD CONSTRAINT "indicateur_valeur_indicateurId_fkey" FOREIGN KEY ("indicateurId") REFERENCES "indicateur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "indicateur_valeur" ADD CONSTRAINT "indicateur_valeur_saisiParId_fkey" FOREIGN KEY ("saisiParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegation" ADD CONSTRAINT "delegation_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adherent" ADD CONSTRAINT "adherent_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adherent" ADD CONSTRAINT "adherent_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adherent_type_handicap" ADD CONSTRAINT "adherent_type_handicap_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adherent_type_handicap" ADD CONSTRAINT "adherent_type_handicap_typeHandicapId_fkey" FOREIGN KEY ("typeHandicapId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion" ADD CONSTRAINT "demande_adhesion_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion" ADD CONSTRAINT "demande_adhesion_delegationSolliciteeId_fkey" FOREIGN KEY ("delegationSolliciteeId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion" ADD CONSTRAINT "demande_adhesion_delegationDerogatoireId_fkey" FOREIGN KEY ("delegationDerogatoireId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion" ADD CONSTRAINT "demande_adhesion_typeHandicapId_fkey" FOREIGN KEY ("typeHandicapId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion" ADD CONSTRAINT "demande_adhesion_traiteeParId_fkey" FOREIGN KEY ("traiteeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_adhesion_piece" ADD CONSTRAINT "demande_adhesion_piece_demandeId_fkey" FOREIGN KEY ("demandeId") REFERENCES "demande_adhesion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cotisation" ADD CONSTRAINT "cotisation_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cotisation" ADD CONSTRAINT "cotisation_saisieParId_fkey" FOREIGN KEY ("saisieParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_categorieId_fkey" FOREIGN KEY ("categorieId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_domaineId_fkey" FOREIGN KEY ("domaineId") REFERENCES "domaine_intervention"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actualite" ADD CONSTRAINT "actualite_valideeParId_fkey" FOREIGN KEY ("valideeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_publicCibleId_fkey" FOREIGN KEY ("publicCibleId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_domaineId_fkey" FOREIGN KEY ("domaineId") REFERENCES "domaine_intervention"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet" ADD CONSTRAINT "projet_valideParId_fkey" FOREIGN KEY ("valideParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet_partenaire" ADD CONSTRAINT "projet_partenaire_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projet_partenaire" ADD CONSTRAINT "projet_partenaire_partenaireId_fkey" FOREIGN KEY ("partenaireId") REFERENCES "partenaire"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_secteurId_fkey" FOREIGN KEY ("secteurId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "referentiel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunite" ADD CONSTRAINT "opportunite_valideeParId_fkey" FOREIGN KEY ("valideeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_valideParId_fkey" FOREIGN KEY ("valideParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "histoire_impact" ADD CONSTRAINT "histoire_impact_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partenaire" ADD CONSTRAINT "partenaire_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_categorieId_fkey" FOREIGN KEY ("categorieId") REFERENCES "referentiel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "album" ADD CONSTRAINT "album_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "album"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cabinet_formation" ADD CONSTRAINT "cabinet_formation_expertiseId_fkey" FOREIGN KEY ("expertiseId") REFERENCES "cabinet_expertise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_devis" ADD CONSTRAINT "demande_devis_expertiseId_fkey" FOREIGN KEY ("expertiseId") REFERENCES "cabinet_expertise"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_devis" ADD CONSTRAINT "demande_devis_traiteeParId_fkey" FOREIGN KEY ("traiteeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message_contact" ADD CONSTRAINT "message_contact_traiteParId_fkey" FOREIGN KEY ("traiteParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demande_partenariat" ADD CONSTRAINT "demande_partenariat_traiteeParId_fkey" FOREIGN KEY ("traiteeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscription" ADD CONSTRAINT "inscription_evenementId_fkey" FOREIGN KEY ("evenementId") REFERENCES "evenement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inscription" ADD CONSTRAINT "inscription_formationId_fkey" FOREIGN KEY ("formationId") REFERENCES "cabinet_formation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "don" ADD CONSTRAINT "don_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rapport" ADD CONSTRAINT "rapport_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rapport" ADD CONSTRAINT "rapport_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rapport" ADD CONSTRAINT "rapport_traiteParId_fkey" FOREIGN KEY ("traiteParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_interne" ADD CONSTRAINT "communication_interne_delegationId_fkey" FOREIGN KEY ("delegationId") REFERENCES "delegation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_interne" ADD CONSTRAINT "communication_interne_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_interne" ADD CONSTRAINT "communication_interne_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_activite" ADD CONSTRAINT "journal_activite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
