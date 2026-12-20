-- Demandes de partenariat : type d'organisation et site internet.
ALTER TABLE "demande_partenariat" ADD COLUMN "typeOrganisation" TEXT NOT NULL DEFAULT 'Non précisé';
ALTER TABLE "demande_partenariat" ALTER COLUMN "typeOrganisation" DROP DEFAULT;
ALTER TABLE "demande_partenariat" ADD COLUMN "siteWeb" TEXT;

-- Événements : image principale.
ALTER TABLE "evenement" ADD COLUMN "imageUrl" TEXT;
