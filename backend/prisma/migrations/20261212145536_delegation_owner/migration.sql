-- Une délégation appartient à une seule OPH ; une OPH peut avoir plusieurs délégations
ALTER TABLE "delegation" ADD COLUMN "ophId" INTEGER;
CREATE INDEX "delegation_ophId_idx" ON "delegation"("ophId");
ALTER TABLE "delegation" ADD CONSTRAINT "delegation_ophId_fkey" FOREIGN KEY ("ophId") REFERENCES "adherent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
