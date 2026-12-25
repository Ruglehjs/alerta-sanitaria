-- Revisiones internas sin relación con el puntero de la edición publicada.
-- Se archiva el texto original, incluidos los signos y decimales de la fuente.
BEGIN;
SET LOCAL lock_timeout = '3s';
CREATE TABLE private_reviews (
    sha256 text PRIMARY KEY CHECK (sha256 = encode(sha256(convert_to(body, 'UTF8')), 'hex')),
    origin text NOT NULL CHECK (origin IN ('edicion-local', 'monitor', 'cotejo')),
    observed_at timestamptz NOT NULL,
    body text NOT NULL CHECK (octet_length(body) BETWEEN 1 AND 25165824),
    CHECK (jsonb_typeof(body::jsonb->'content') = 'object'
           AND body::jsonb->>'origin' = origin
           AND (body::jsonb->>'observed')::timestamptz = observed_at)
);
CREATE INDEX private_review_dates ON private_reviews(origin, observed_at DESC);
-- Solo para administración. El lector público sigue viendo la edición aprobada.
CREATE VIEW latest_private_reviews AS
    SELECT DISTINCT ON (origin) origin, observed_at, sha256, body::jsonb->'content' AS content
    FROM private_reviews ORDER BY origin, observed_at DESC, sha256 DESC;
COMMIT;
