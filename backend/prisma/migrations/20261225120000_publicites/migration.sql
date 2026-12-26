-- CreateEnum
CREATE TYPE "TypePublicite" AS ENUM ('IMAGE_TEXTE', 'IMAGE_SEULE');

-- CreateTable
CREATE TABLE "publicite" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "type" "TypePublicite" NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "texteAlternatif" TEXT NOT NULL,
    "texte" TEXT,
    "lienUrl" TEXT,
    "libelleLien" TEXT,
    "statut" "StatutPublication" NOT NULL DEFAULT 'BROUILLON',
    "dateDebut" TIMESTAMP(3),
    "dateFin" TIMESTAMP(3),
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publicite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "publicite_statut_dateDebut_dateFin_idx" ON "publicite"("statut", "dateDebut", "dateFin");
