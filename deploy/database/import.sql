-- This transaction has a private temporary table input containing one package.
SET LOCAL datestyle TO 'ISO, YMD';
CREATE TEMP TABLE pending ON COMMIT DROP AS
    SELECT doc->>'edition' AS id, (doc->>'catalog')::jsonb AS catalog, doc->'revision' AS rev,
           doc->'files' AS files, doc->'history' AS history, doc
    FROM (SELECT convert_from(decode(payload, 'base64'), 'UTF8')::jsonb AS doc FROM input) data;

INSERT INTO objects
    SELECT key, value FROM pending, jsonb_each_text(doc->'objects')
    ON CONFLICT DO NOTHING;
INSERT INTO snapshots
    SELECT key, value FROM pending, jsonb_each_text(doc->'snapshots')
    ON CONFLICT DO NOTHING;
INSERT INTO historical_cuts
    SELECT key, value FROM pending, jsonb_each(history)
    ON CONFLICT DO NOTHING;
INSERT INTO editions
    SELECT id, doc->>'commit', rev->>'version', doc->>'catalogHash', catalog->'events', catalog->'reports'
    FROM pending ON CONFLICT DO NOTHING;
INSERT INTO documents
    SELECT id, key, value FROM pending, jsonb_each_text(files)
    ON CONFLICT DO NOTHING;
INSERT INTO studies
    SELECT id, body->>'id', n, body - 'points'
    FROM pending, jsonb_array_elements(catalog->'studies') WITH ORDINALITY s(body,n)
    ON CONFLICT DO NOTHING;

CREATE TEMP TABLE batch ON COMMIT DROP AS
    SELECT id, s.body->>'id' AS study, n, sha256(convert_to(p.point::text, 'UTF8')) AS fingerprint, p.point
    FROM pending, jsonb_array_elements(catalog->'studies') s(body),
         jsonb_array_elements(s.body->'points') WITH ORDINALITY p(point,n);
INSERT INTO readings SELECT fingerprint, point FROM batch ON CONFLICT DO NOTHING;
INSERT INTO study_points SELECT id, study, n, fingerprint FROM batch ON CONFLICT DO NOTHING;
INSERT INTO reviews (edition, checked_at)
    SELECT id, (rev->>'checkedAt')::timestamptz FROM pending ON CONFLICT DO NOTHING;

-- Reverting just the code can legitimately select an earlier edition at the
-- same review time. Never rewrite the previous review or regress its clock.
INSERT INTO active_review
    SELECT true, id, (rev->>'checkedAt')::timestamptz FROM pending
    ON CONFLICT (singleton) DO UPDATE
        SET edition=EXCLUDED.edition, checked_at=EXCLUDED.checked_at
        WHERE active_review.checked_at <= EXCLUDED.checked_at
          AND (active_review.edition, active_review.checked_at)
              IS DISTINCT FROM (EXCLUDED.edition, EXCLUDED.checked_at);

-- Do not advance the mirror if any reading, document, link or review differs.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pending p JOIN current_edition c ON p.id = c.edition
        WHERE c.version = rev->>'version' AND c.commit_sha = doc->>'commit'
          AND c.catalog_hash = doc->>'catalogHash'
          AND c.catalog_hash = encode(sha256(convert_to(doc->>'catalog', 'UTF8')), 'hex')
          AND c.version = files->>'data/snapshot.json'
          AND (SELECT csv_hash FROM snapshots WHERE version=c.version) = files->>'data/mediciones.csv'
          AND c.checked_at = (rev->>'checkedAt')::timestamptz
          AND (SELECT catalog FROM active_catalog) = p.catalog
          AND (SELECT count(*) FROM current_readings) = (SELECT count(*) FROM batch)
          AND (SELECT jsonb_object_agg(path, hash) FROM documents WHERE edition=p.id) = p.files
          AND NOT EXISTS (SELECT FROM jsonb_each_text(doc->'snapshots') pair
              WHERE NOT EXISTS (SELECT FROM snapshots s WHERE s.version=pair.key AND s.csv_hash=pair.value))
          AND NOT EXISTS (SELECT FROM jsonb_each(p.history) old
              WHERE NOT EXISTS (SELECT FROM historical_cuts h WHERE h.version=old.key AND h.revision=old.value))
    ) THEN
        RAISE EXCEPTION 'Inconsistent or stale edition';
    END IF;
END $$;
