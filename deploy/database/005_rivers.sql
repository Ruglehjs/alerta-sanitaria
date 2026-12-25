-- Consultas de administración. La prueba de publicación compara cada archivo
-- fuente por separado y nunca incorpora material de una revisión local.
BEGIN;
SET LOCAL lock_timeout = '3s';
CREATE VIEW published_news_by_river AS
    SELECT edition, river, published, headline, source_url, body->>'fuente' AS source,
           body->>'texto' AS summary, body->>'tipo' AS category,
           (body->>'consulta')::date AS consulted, body->>'ubicacion' AS evidence
    FROM current_river_news
    UNION ALL
    SELECT e.edition, coalesce(nullif(n->>6,''),'mapocho'), (n->>0)::date, n->>3, n->>5,
           n->>2, n->>4, n->>1, (n->>7)::date, n->>8
    FROM current_edition e, jsonb_array_elements(e.reports) n;
GRANT SELECT ON published_news_by_river TO mirror_writer;

-- Mantener consultas por río durante la revisión sin tocar la edición activa.
-- Cada fila conserva el documento, su localizador y la fecha exacta de consulta.
CREATE VIEW private_river_records AS
    WITH draft AS MATERIALIZED (
        SELECT sha256, observed_at, content->'files' AS files
        FROM latest_private_reviews WHERE origin='edicion-local'
    )
    SELECT sha256, observed_at, f.kind, i->>'caso' AS river,
           (i->>'fecha')::date AS day, i->>'url' AS source_url, i AS body
    FROM draft,
         (VALUES ('medicion','src/rios/muestras.json'),('noticia','src/rios/noticias.json')) f(kind,path),
         jsonb_array_elements((files->>f.path)::jsonb) i
    UNION ALL
    SELECT sha256, observed_at, 'hito', c->>'id', (h->>'fecha')::date, h->>'url', h
    FROM draft, jsonb_array_elements((files->>'src/rios/casos.json')::jsonb) c,
         jsonb_array_elements(c->'hitos') h;
COMMIT;
