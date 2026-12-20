-- AlterTable
ALTER TABLE "partenaire" ALTER COLUMN "typeId" DROP NOT NULL,
ADD COLUMN     "dateDebut" DATE,
ADD COLUMN     "dateFin" DATE;

-- Référentiel : ajouter "Autre" pour les types de partenaire si absent
INSERT INTO "referentiel" ("liste", "libelle", "ordre", "actif", "createdAt", "updatedAt")
SELECT 'TYPE_PARTENAIRE', 'Autre',
       COALESCE((SELECT MAX("ordre") + 1 FROM "referentiel" WHERE "liste" = 'TYPE_PARTENAIRE'), 0),
       true, NOW(), NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM "referentiel" WHERE "liste" = 'TYPE_PARTENAIRE' AND "libelle" = 'Autre'
);