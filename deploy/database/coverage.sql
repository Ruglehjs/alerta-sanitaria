-- Solo lectura. Una fila por grupo y tipo, sin sumar las mismas tomas de
-- Maipo que también se muestran en el explorador general. La copia de una
-- ficha no acredita que estén archivados los anexos a los que enlaza.
WITH draft AS MATERIALIZED (
    SELECT sha256, (content->'files'->>'catalog.json')::jsonb AS catalog
    FROM latest_private_reviews WHERE origin='edicion-local'
), items AS (
    SELECT river, kind, ARRAY[source_url] AS links FROM private_river_records
    UNION ALL
    SELECT 'catalogo-general', 'medicion', ARRAY[p->>'url']
    FROM draft, jsonb_array_elements(catalog->'studies') s, jsonb_array_elements(s->'points') p
    UNION ALL
    SELECT coalesce(nullif(article->>6,''),'mapocho'), 'noticia', ARRAY[article->>5]
    FROM draft, jsonb_array_elements(catalog->'reports') article
    UNION ALL
    SELECT 'mapocho', 'hito', ARRAY(SELECT ref->>1 FROM jsonb_array_elements(event->'refs') ref)
    FROM draft, jsonb_array_elements(catalog->'events') event
), records AS (
    SELECT row_number() OVER () AS id, * FROM items
), links AS MATERIALIZED (
    -- No sumar dos veces un PDF citado en varias páginas del mismo hito.
    SELECT DISTINCT id, split_part(link, '#', 1) AS url
    FROM records, unnest(links) link WHERE link LIKE 'https://%'
), copies AS (
    SELECT l.id, l.url, s.sha256 IS NOT NULL AS present
    FROM links l LEFT JOIN last_source_copy s ON s.url=l.url
), per_record AS (
    SELECT r.river, r.kind, count(c.url) AS cited,
           count(c.url) FILTER (WHERE c.present) AS saved
    FROM records r LEFT JOIN copies c USING (id)
    GROUP BY r.river, r.kind, r.id
), totals AS (
    SELECT river, kind, count(*) AS total,
           count(*) FILTER (WHERE cited>0 AND saved=cited) AS completas,
           count(*) FILTER (WHERE saved>0 AND saved<cited) AS parciales,
           count(*) FILTER (WHERE cited>0 AND saved=0) AS pendientes,
           count(*) FILTER (WHERE cited=0) AS sin_enlace_externo
    FROM per_record GROUP BY river, kind
), missing AS (
    SELECT r.river, r.kind, array_agg(DISTINCT c.url ORDER BY c.url) AS urls
    FROM copies c JOIN records r USING (id) WHERE NOT c.present
    GROUP BY r.river, r.kind
)
SELECT (SELECT sha256 FROM draft) AS edicion, t.*, coalesce(m.urls, ARRAY[]::text[]) AS faltantes
FROM totals t LEFT JOIN missing m USING (river,kind)
ORDER BY river,kind;
