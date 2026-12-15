-- Espace membres : fusion des fonctionnalités de l'espace OPH dans l'API unique.
-- Migration additive : aucune table, colonne ou donnée existante n'est supprimée ni renommée.

-- AlterEnum : brouillon d'une proposition OPH (pas encore soumise à validation)
ALTER TYPE "StatutValidation" ADD VALUE 'BROUILLON' BEFORE 'EN_ATTENTE';

-- AlterTable : documents proposés par une OPH
ALTER TABLE "document" ADD COLUMN     "adherentId" INTEGER,
ADD COLUMN     "soumisParId" INTEGER,
ADD COLUMN     "statutValidation" "StatutValidation" NOT NULL DEFAULT 'VALIDEE',
ADD COLUMN     "valideParId" INTEGER,
ADD COLUMN     "valideLe" TIMESTAMP(3),
ADD COLUMN     "motifRefus" TEXT;

-- AlterTable : date de traitement d'un rapport
ALTER TABLE "rapport" ADD COLUMN     "traiteLe" TIMESTAMP(3);

-- AlterTable : archivage d'une communication
ALTER TABLE "communication_interne" ADD COLUMN     "archiveeLe" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "communication_lecture" (
    "communicationId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "lueLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "communication_lecture_pkey" PRIMARY KEY ("communicationId","userId")
);

-- CreateTable
CREATE TABLE "piece_jointe" (
    "id" SERIAL NOT NULL,
    "nomFichier" TEXT NOT NULL,
    "fichierUrl" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "actualiteId" INTEGER,
    "projetId" INTEGER,
    "rapportId" INTEGER,
    "ajouteeParId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "piece_jointe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "document_adherentId_statutValidation_idx" ON "document"("adherentId", "statutValidation");

-- CreateIndex
CREATE INDEX "communication_lecture_userId_idx" ON "communication_lecture"("userId");

-- CreateIndex
CREATE INDEX "piece_jointe_actualiteId_idx" ON "piece_jointe"("actualiteId");

-- CreateIndex
CREATE INDEX "piece_jointe_projetId_idx" ON "piece_jointe"("projetId");

-- CreateIndex
CREATE INDEX "piece_jointe_rapportId_idx" ON "piece_jointe"("rapportId");

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_soumisParId_fkey" FOREIGN KEY ("soumisParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_valideParId_fkey" FOREIGN KEY ("valideParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_lecture" ADD CONSTRAINT "communication_lecture_communicationId_fkey" FOREIGN KEY ("communicationId") REFERENCES "communication_interne"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "communication_lecture" ADD CONSTRAINT "communication_lecture_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piece_jointe" ADD CONSTRAINT "piece_jointe_actualiteId_fkey" FOREIGN KEY ("actualiteId") REFERENCES "actualite"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piece_jointe" ADD CONSTRAINT "piece_jointe_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "projet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piece_jointe" ADD CONSTRAINT "piece_jointe_rapportId_fkey" FOREIGN KEY ("rapportId") REFERENCES "rapport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "piece_jointe" ADD CONSTRAINT "piece_jointe_ajouteeParId_fkey" FOREIGN KEY ("ajouteeParId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
