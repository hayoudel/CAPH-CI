ALTER TABLE "demande_adhesion" ADD COLUMN IF NOT EXISTS "complementRecuLe" TIMESTAMP(3);

-- Noms de fichiers enregistrés en latin1 au lieu d'UTF-8 (ex. « IDENTITÃ\u0089 » -> « IDENTITÉ »).
-- Conversion ligne par ligne ; une valeur non convertible est laissée telle quelle.
CREATE OR REPLACE FUNCTION pg_temp.nom_utf8(nom TEXT) RETURNS TEXT AS $$
BEGIN
    IF nom IS NULL OR nom !~ '[ÂÃ]' THEN RETURN nom; END IF;
    RETURN convert_from(convert_to(nom, 'LATIN1'), 'UTF8');
EXCEPTION WHEN OTHERS THEN
    RETURN nom;
END;
$$ LANGUAGE plpgsql;

UPDATE "demande_adhesion_piece" SET "nomFichier" = pg_temp.nom_utf8("nomFichier") WHERE "nomFichier" ~ '[ÂÃ]';
UPDATE "piece_jointe"           SET "nomFichier" = pg_temp.nom_utf8("nomFichier") WHERE "nomFichier" ~ '[ÂÃ]';
UPDATE "document"               SET "nomFichier" = pg_temp.nom_utf8("nomFichier") WHERE "nomFichier" ~ '[ÂÃ]';
UPDATE "rapport"                SET "nomFichier" = pg_temp.nom_utf8("nomFichier") WHERE "nomFichier" ~ '[ÂÃ]';
