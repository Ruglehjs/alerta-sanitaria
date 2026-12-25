-- Install once in the dedicated, empty alerta database, with ON_ERROR_STOP.
BEGIN;
REVOKE ALL ON DATABASE alerta FROM PUBLIC;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE ROLE mirror_writer NOLOGIN;
GRANT TEMP ON DATABASE alerta TO mirror_writer;

COMMIT;
