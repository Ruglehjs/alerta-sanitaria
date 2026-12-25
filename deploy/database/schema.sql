BEGIN;
-- Preserve the exact JSON/CSV bytes, including their original line endings.
CREATE TABLE objects (
    hash text PRIMARY KEY,
    body text NOT NULL,
    CHECK (hash = encode(sha256(convert_to(body, 'UTF8')), 'hex'))
);
CREATE TABLE snapshots (
    version text PRIMARY KEY REFERENCES objects(hash),
    csv_hash text NOT NULL REFERENCES objects(hash)
);
CREATE TABLE editions (
    edition text PRIMARY KEY CHECK (edition ~ '^[0-9a-f]{64}$'),
    commit_sha text NOT NULL CHECK (commit_sha ~ '^[0-9a-f]{40}$'),
    version text NOT NULL REFERENCES snapshots(version),
    catalog_hash text NOT NULL,
    events jsonb NOT NULL CHECK (jsonb_array_length(events) > 0),
    reports jsonb NOT NULL CHECK (jsonb_array_length(reports) > 0)
);
CREATE TABLE documents (
    edition text REFERENCES editions,
    path text NOT NULL,
    hash text NOT NULL REFERENCES objects,
    PRIMARY KEY (edition, path)
);
-- Earlier cuts from state/history have no proven association with a site commit.
CREATE TABLE historical_cuts (
    version text PRIMARY KEY REFERENCES snapshots,
    revision jsonb NOT NULL CHECK (revision->>'version' IS NOT DISTINCT FROM version)
);
CREATE TABLE reviews (
    edition text REFERENCES editions,
    checked_at timestamptz NOT NULL,
    imported_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (edition, checked_at)
);
CREATE TABLE active_review (
    singleton boolean PRIMARY KEY CHECK (singleton),
    edition text NOT NULL,
    checked_at timestamptz NOT NULL,
    FOREIGN KEY (edition, checked_at) REFERENCES reviews
);
GRANT INSERT, UPDATE, SELECT ON active_review TO mirror_writer;
CREATE VIEW current_edition AS
    SELECT e.*, r.checked_at, r.imported_at
    FROM active_review a JOIN reviews r USING (edition, checked_at)
    JOIN editions e USING (edition);

-- A rendered reading retains its exact text as well as the numerical result or threshold.
-- Multiple studies can use the same station/time and document row.
CREATE TABLE readings (
    fingerprint bytea PRIMARY KEY,
    point jsonb NOT NULL,
    study text GENERATED ALWAYS AS (point->>'study') STORED NOT NULL,
    site text GENERATED ALWAYS AS (point->>'site') STORED NOT NULL,
    parameter text GENERATED ALWAYS AS (point->>'parameter') STORED NOT NULL,
    measured numeric GENERATED ALWAYS AS ((point->>'value')::numeric) STORED,
    threshold numeric GENERATED ALWAYS AS ((point->>'limit')::numeric) STORED,
    CHECK (fingerprint = sha256(convert_to(point::text, 'UTF8'))),
    CHECK (num_nonnulls(measured, threshold) = 1),
    CHECK ((threshold IS NOT NULL) = (left(point->>'raw', 1) = '<')),
    CHECK (point ?& ARRAY['day','time','unit','raw','source','url','published','method'])
);
CREATE INDEX readings_by_series ON readings (study, site, parameter, (point->>'day'));
CREATE TABLE studies (
    edition text REFERENCES editions,
    study text NOT NULL,
    position integer NOT NULL,
    metadata jsonb NOT NULL CHECK (metadata->>'id' IS NOT DISTINCT FROM study),
    PRIMARY KEY (edition, study),
    UNIQUE (edition, position)
);
CREATE TABLE study_points (
    edition text NOT NULL,
    study text NOT NULL,
    position integer NOT NULL,
    fingerprint bytea NOT NULL REFERENCES readings,
    FOREIGN KEY (edition, study) REFERENCES studies,
    PRIMARY KEY (edition, study, position)
);
CREATE INDEX points_by_reading ON study_points (fingerprint);

CREATE VIEW current_readings AS
    SELECT s.study, s.metadata->>'area' AS area, s.metadata->>'mode' AS mode,
           r.site, r.parameter, (point->>'day')::date AS local_day,
           nullif(point->>'time','')::time AS local_time, point->>'unit' AS unit,
           point->>'raw' AS displayed, measured, threshold, point->>'sample' AS sample,
           (point->>'row')::integer AS sheet_row, point->>'method' AS method,
           point->>'url' AS source_url, (point->>'published')::date AS source_date,
           point->>'dateLabel' AS date_label, e.edition, r.point,
           point->>'source' AS source, point->>'parameterLabel' AS parameter_label,
           s.position AS study_position, sp.position AS reading_position
    FROM current_edition e JOIN studies s USING (edition)
    JOIN study_points sp USING (edition, study)
    JOIN readings r ON r.fingerprint = sp.fingerprint AND r.study = sp.study;
CREATE VIEW current_events AS
    SELECT item AS event, n AS position FROM current_edition,
        jsonb_array_elements(events) WITH ORDINALITY AS x(item,n);
CREATE VIEW current_reports AS
    SELECT item->>0 AS day, item->>1 AS category, item->>2 AS source,
           item->>3 AS headline, item->>4 AS summary, item->>5 AS url, n AS position
    FROM current_edition, jsonb_array_elements(reports) WITH ORDINALITY AS x(item,n);

-- Round-trip with the original order, including repeated measurements.
CREATE VIEW active_catalog AS
    SELECT jsonb_build_object('events', e.events, 'reports', e.reports, 'studies', (
        SELECT jsonb_agg(s.metadata || jsonb_build_object('points', (
            SELECT jsonb_agg(r.point ORDER BY sp.position)
            FROM study_points sp JOIN readings r USING (fingerprint)
            WHERE sp.edition = s.edition AND sp.study = s.study AND r.study = s.study
        )) ORDER BY s.position)
        FROM studies s WHERE s.edition = e.edition
    )) AS catalog
    FROM current_edition e;

GRANT SELECT ON ALL TABLES IN SCHEMA public TO mirror_writer;
GRANT INSERT ON objects, snapshots, historical_cuts, documents, editions, reviews,
                studies, study_points, readings TO mirror_writer;
COMMIT;
