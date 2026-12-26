#!/usr/bin/env bash
set -euo pipefail

IMAGE="${1:-arabi-platform:ci}"
RUN_SUFFIX="${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}-$$"
CONTAINER="arabi-web-ci-${RUN_SUFFIX}"
VOLUME="arabi-web-ci-${RUN_SUFFIX}"
HEALTH_FILE="$(mktemp)"

if ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "Required image '$IMAGE' is not available." >&2
  exit 1
fi

if docker container inspect "$CONTAINER" >/dev/null 2>&1; then
  echo "Refusing to reuse existing container '$CONTAINER'." >&2
  exit 1
fi

if docker volume inspect "$VOLUME" >/dev/null 2>&1; then
  echo "Refusing to reuse existing volume '$VOLUME'." >&2
  exit 1
fi

docker volume create "$VOLUME" >/dev/null

cleanup() {
  docker rm --force "$CONTAINER" >/dev/null 2>&1 || true
  docker volume rm "$VOLUME" >/dev/null 2>&1 || true
  rm -f "$HEALTH_FILE"
}
trap cleanup EXIT

start_container() {
  local sqlite_path="$1"

  docker run --detach \
    --name "$CONTAINER" \
    --publish '127.0.0.1::3000' \
    --mount "type=volume,source=$VOLUME,target=/workspace/data" \
    --env ACL_DB_DRIVER=sqlite \
    --env "ACL_SQLITE_PATH=$sqlite_path" \
    "$IMAGE" >/dev/null

  HOST_PORT="$(docker port "$CONTAINER" 3000/tcp | awk -F: 'END { print $NF }')"
  if [[ ! "$HOST_PORT" =~ ^[0-9]+$ ]]; then
    echo "Could not determine the published web port." >&2
    docker logs "$CONTAINER" >&2 || true
    return 1
  fi
}

wait_for_health() {
  local attempt

  for attempt in $(seq 1 60); do
    if curl --fail --silent --show-error --max-time 2 \
      "http://127.0.0.1:$HOST_PORT/api/v1/health" \
      --output "$HEALTH_FILE" 2>/dev/null; then
      node - "$HEALTH_FILE" <<'NODE'
const fs = require('node:fs');
const health = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (health.status !== 'ok' || health.database !== 'sqlite' || health.fts5 !== true) {
  console.error('Unexpected health response:', health);
  process.exit(1);
}
console.log('Web health check passed:', JSON.stringify({
  status: health.status,
  database: health.database,
  fts5: health.fts5,
  entries: health.entries,
}));
NODE
      return
    fi
    sleep 2
  done

  echo "Web health endpoint did not become ready." >&2
  docker logs "$CONTAINER" >&2 || true
  return 1
}

echo "Starting web container with an absolute SQLite path."
start_container '/workspace/data/acl.sqlite'
wait_for_health
docker exec "$CONTAINER" test -s /workspace/data/acl.sqlite

echo "Writing a disposable persistence marker into the CI database."
docker exec "$CONTAINER" node -e '
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync("/workspace/data/acl.sqlite");
  db.exec("CREATE TABLE IF NOT EXISTS ci_persistence_probe (id TEXT PRIMARY KEY)");
  db.prepare("INSERT OR IGNORE INTO ci_persistence_probe (id) VALUES (?)")
    .run("github-actions-volume-check");
  db.close();
'

echo "Recreating the container while retaining its named volume."
docker rm --force "$CONTAINER" >/dev/null
start_container '/workspace/data/acl.sqlite'
wait_for_health
docker exec "$CONTAINER" node -e '
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync("/workspace/data/acl.sqlite");
  const row = db.prepare("SELECT id FROM ci_persistence_probe WHERE id = ?")
    .get("github-actions-volume-check");
  db.close();
  if (!row) {
    console.error("SQLite persistence marker was not retained after container recreation.");
    process.exit(1);
  }
  console.log("SQLite data persisted across container recreation.");
'

echo "Checking a workspace-relative SQLite path."
docker rm --force "$CONTAINER" >/dev/null
start_container 'data/relative.sqlite'
wait_for_health
docker exec "$CONTAINER" test -s /workspace/data/relative.sqlite

echo "Docker runtime and SQLite volume checks passed."
