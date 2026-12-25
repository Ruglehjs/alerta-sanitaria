#!/bin/sh
# Solo para una instancia nueva. Nunca reemplaza un volumen preexistente.
set -eu
cd "$(dirname "$0")"
volume=alerta-sanitaria-pg18
if docker volume inspect "$volume" >/dev/null 2>&1 || docker container inspect alerta-sanitaria-db >/dev/null 2>&1; then
  echo "Ya existe la instancia o su volumen. Revisa el estado antes de continuar." >&2
  exit 1
fi
docker compose config -q
docker volume create "$volume" >/dev/null
docker compose run --rm --no-deps --entrypoint initdb db -D /var/lib/postgresql/18/docker \
    --no-locale --encoding=UTF8 --auth-local=peer --auth-host=scram-sha-256 --data-checksums
docker compose up -d --wait --wait-timeout 60 db
docker exec --user postgres alerta-sanitaria-db createdb alerta
