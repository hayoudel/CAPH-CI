-- Une OPH n'est plus rattachée à une délégation : c'est la délégation qui appartient à une OPH (delegation.ophId).
-- Reprise des données : une délégation sans OPH qui ne comptait qu'une seule OPH rattachée lui est attribuée.
UPDATE "delegation" d
SET "ophId" = sub."adherentId"
FROM (
    SELECT "delegationId", MIN("id") AS "adherentId"
    FROM "adherent"
    WHERE "delegationId" IS NOT NULL AND "type" = 'PERSONNE_MORALE'
    GROUP BY "delegationId"
    HAVING COUNT(*) = 1
) sub
WHERE d."id" = sub."delegationId" AND d."ophId" IS NULL;

ALTER TABLE "adherent" DROP CONSTRAINT IF EXISTS "adherent_delegationId_fkey";
DROP INDEX IF EXISTS "adherent_delegationId_idx";
ALTER TABLE "adherent" DROP COLUMN "delegationId";
