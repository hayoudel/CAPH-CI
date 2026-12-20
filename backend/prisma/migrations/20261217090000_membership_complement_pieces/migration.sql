-- AlterTable
ALTER TABLE "demande_adhesion" ADD COLUMN "complementPieces" TEXT[] DEFAULT ARRAY[]::TEXT[] NOT NULL;