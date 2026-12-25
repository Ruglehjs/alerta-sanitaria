-- Forward migration. No changes to the historical tables or active pointer.
-- The previous publisher can run unchanged with these views in place.
BEGIN;
SET LOCAL lock_timeout = '3s';
CREATE VIEW current_series_pages AS
WITH ranked AS (
  SELECT study, site, parameter, reading_position,
         row_number() OVER (
            PARTITION BY study, site, parameter
            ORDER BY local_day DESC, local_time DESC NULLS LAST,
                     coalesce(sample, '') COLLATE "C" DESC,
                     coalesce(sheet_row, 0) DESC, reading_position DESC
         ) - 1 AS i
  FROM current_readings
)
SELECT study, site, parameter, (i / 25)::integer + 1 AS page,
       array_agg(reading_position ORDER BY i) AS positions
FROM ranked GROUP BY study, site, parameter, i / 25;

-- Only curated material, indexed by its exact source file in this edition.
-- These records can include means and strict lower bounds (>) that must
-- never be interpreted as an exact concentration in the SMA daily series.
CREATE VIEW current_rivers AS
    SELECT d.edition, c.item->>'id' AS river, c.item->>'region' AS region,
           c.item->>'nombre' AS name, c.item AS body, c.position
    FROM current_edition e JOIN documents d USING (edition) JOIN objects o USING (hash),
         LATERAL jsonb_array_elements(o.body::jsonb) WITH ORDINALITY c(item,position)
    WHERE d.path='src/rios/casos.json';
CREATE VIEW current_river_events AS
    SELECT r.river, (h.item->>'fecha')::date AS event_day, h.item->>'titulo' AS title,
           h.item->>'url' AS source_url, h.item AS body, h.position
    FROM current_rivers r,
         jsonb_array_elements(r.body->'hitos') WITH ORDINALITY h(item,position);
CREATE VIEW current_river_samples AS
    SELECT d.edition, s.item->>'caso' AS river, s.item->>'lugar' AS site,
           (s.item->>'fecha')::date AS local_day, (s.item->>'hora')::time AS local_time,
           s.item->>'parametro' AS parameter, s.item->>'fraccion' AS fraction,
           s.item->>'signo' AS operator, (s.item->>'valor')::numeric AS amount,
           s.item->>'unidad' AS unit, s.item->>'url' AS source_url,
           s.item AS body, s.position
    FROM current_edition e JOIN documents d USING (edition) JOIN objects o USING (hash),
         LATERAL jsonb_array_elements(o.body::jsonb) WITH ORDINALITY s(item,position)
    WHERE d.path='src/rios/muestras.json';

GRANT SELECT ON current_series_pages, current_rivers, current_river_events,
                current_river_samples TO mirror_writer;
COMMIT;
