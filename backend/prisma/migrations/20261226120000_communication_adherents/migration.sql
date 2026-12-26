-- Communications ciblées sur plusieurs adhérents (« Nouveaux membres »)
CREATE TABLE "communication_adherent" (
    "communicationId" INTEGER NOT NULL,
    "adherentId" INTEGER NOT NULL,

    CONSTRAINT "communication_adherent_pkey" PRIMARY KEY ("communicationId","adherentId")
);

CREATE INDEX "communication_adherent_adherentId_idx" ON "communication_adherent"("adherentId");

ALTER TABLE "communication_adherent" ADD CONSTRAINT "communication_adherent_communicationId_fkey" FOREIGN KEY ("communicationId") REFERENCES "communication_interne"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "communication_adherent" ADD CONSTRAINT "communication_adherent_adherentId_fkey" FOREIGN KEY ("adherentId") REFERENCES "adherent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reprise des communications existantes adressées à un seul adhérent
INSERT INTO "communication_adherent" ("communicationId","adherentId")
SELECT "id","adherentId" FROM "communication_interne" WHERE "cible" = 'ADHERENT' AND "adherentId" IS NOT NULL;
