#!/usr/bin/env bash
set -euo pipefail

RUN_ID="${GITHUB_RUN_ID:-local}"
RUN_ATTEMPT="${GITHUB_RUN_ATTEMPT:-1}"
PROJECT="arabi-pg-ci-${RUN_ID}-${RUN_ATTEMPT}-$$"
OVERRIDE_FILE="$(mktemp)"
POSTGRES_PASSWORD="ci-${RUN_ID}-${RUN_ATTEMPT}-$$"
export POSTGRES_PASSWORD

COMPOSE=(
  docker compose
  --project-name "$PROJECT"
  --file docker-compose.yml
  --file "$OVERRIDE_FILE"
  --profile postgresql
)

# Remove the host port mapping for this disposable test. The test container is
# reachable only on its isolated Compose network.
cat >"$OVERRIDE_FILE" <<'YAML'
services:
  postgres:
    ports: !reset []
YAML

# Refuse to reuse any resource if the supposedly unique project name collides.
if [[ -n "$(docker ps -aq --filter "label=com.docker.compose.project=$PROJECT")" ]] ||
   [[ -n "$(docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT")" ]] ||
   [[ -n "$(docker network ls -q --filter "label=com.docker.compose.project=$PROJECT")" ]]; then
  echo "Refusing to reuse existing Docker resources for project '$PROJECT'." >&2
  rm -f "$OVERRIDE_FILE"
  exit 1
fi

cleanup() {
  "${COMPOSE[@]}" down --volumes --remove-orphans >/dev/null 2>&1 || true
  rm -f "$OVERRIDE_FILE"
}
trap cleanup EXIT

"${COMPOSE[@]}" config --quiet
"${COMPOSE[@]}" up --detach postgres

CONTAINER_ID=""
for attempt in $(seq 1 60); do
  CONTAINER_ID="$("${COMPOSE[@]}" ps --quiet postgres)"
  if [[ -n "$CONTAINER_ID" ]]; then
    HEALTH="$(docker inspect --format '{{.State.Health.Status}}' "$CONTAINER_ID" 2>/dev/null || true)"
    if [[ "$HEALTH" == "healthy" ]]; then
      break
    fi
    if [[ "$HEALTH" == "unhealthy" ]]; then
      echo "PostgreSQL Compose healthcheck failed." >&2
      "${COMPOSE[@]}" logs postgres >&2 || true
      exit 1
    fi
  fi
  sleep 2
done

if [[ -z "$CONTAINER_ID" ]] ||
   [[ "$(docker inspect --format '{{.State.Health.Status}}' "$CONTAINER_ID" 2>/dev/null || true)" != "healthy" ]]; then
  echo "PostgreSQL Compose service did not become healthy." >&2
  "${COMPOSE[@]}" logs postgres >&2 || true
  exit 1
fi

if [[ -n "$(docker port "$CONTAINER_ID" 5432/tcp 2>/dev/null || true)" ]]; then
  echo "PostgreSQL test unexpectedly published a host port." >&2
  exit 1
fi

TABLE_COUNT="$("${COMPOSE[@]}" exec --no-TTY postgres psql -U acl_user -d acl -v ON_ERROR_STOP=1 -Atqc \
  "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'acl' AND table_type = 'BASE TABLE';")"
if [[ "$TABLE_COUNT" != "22" ]]; then
  echo "Expected 22 draft ACL tables, found '$TABLE_COUNT'." >&2
  exit 1
fi

MIGRATION="$("${COMPOSE[@]}" exec --no-TTY postgres psql -U acl_user -d acl -v ON_ERROR_STOP=1 -Atqc \
  "SELECT version FROM acl.schema_migration WHERE version = '001_initial_schema';")"
if [[ "$MIGRATION" != "001_initial_schema" ]]; then
  echo "The draft PostgreSQL migration record was not created." >&2
  exit 1
fi

echo "PostgreSQL Compose health and draft schema initialization passed (22 tables)."
