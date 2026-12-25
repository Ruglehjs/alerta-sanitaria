-- Archivo de trabajo privado. Una consulta no activa una edición ni concede
-- acceso a los originales al usuario del publicador.
BEGIN;
SET LOCAL lock_timeout = '3s';
CREATE TABLE source_files (
    sha256 text PRIMARY KEY CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 100663296),
    stored_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
-- Bloques acotados para la importación, pg_dump y la prueba de restauración.
CREATE TABLE source_chunks (
    sha256 text REFERENCES source_files,
    part integer CHECK (part >= 0),
    body bytea NOT NULL CHECK (octet_length(body) BETWEEN 1 AND 524288),
    checksum bytea NOT NULL CHECK (checksum = sha256(body)),
    PRIMARY KEY (sha256, part)
);
CREATE TABLE source_captures (
    capture text PRIMARY KEY CHECK (capture ~ '^[0-9a-f]{64}$'),
    url text NOT NULL CHECK (url LIKE 'https://%' AND length(url) <= 1600),
    observed_at timestamptz NOT NULL,
    kind text NOT NULL CHECK (kind IN ('indice','html','pdf','zip','xlsx','jpeg','json','csv','webp','png')),
    rivers text[] NOT NULL,
    origin text NOT NULL CHECK (origin IN ('consulta','copia-local','revision','catalogo')),
    sha256 text NOT NULL REFERENCES source_files
);
CREATE INDEX source_history ON source_captures(url, observed_at DESC);
CREATE INDEX source_hash ON source_captures(sha256);
CREATE INDEX source_by_river ON source_captures USING gin(rivers);
CREATE VIEW last_source_copy AS
    SELECT DISTINCT ON (url) url, observed_at, kind, origin, rivers, sha256, size_bytes
    FROM source_captures JOIN source_files USING (sha256)
    ORDER BY url, observed_at DESC, capture DESC;

-- Aún no hay noticias regionales en ediciones anteriores. El archivo de la
-- edición (no los borradores ni los originales) es la fuente de la vista.
CREATE VIEW current_river_news AS
    SELECT d.edition, n.item->>'caso' AS river, (n.item->>'fecha')::date AS published,
           n.item->>'titulo' AS headline, n.item->>'url' AS source_url,
           n.item AS body, n.position
    FROM current_edition e JOIN documents d USING (edition) JOIN objects o USING (hash),
         LATERAL jsonb_array_elements(o.body::jsonb) WITH ORDINALITY n(item,position)
    WHERE d.path='src/rios/noticias.json';
GRANT SELECT ON current_river_news TO mirror_writer;
COMMIT;
