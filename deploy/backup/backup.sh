#!/usr/bin/env bash
set -euo pipefail
umask 077

: "${RESTIC_REPOSITORY:?}" "${RESTIC_PASSWORD_FILE:?}" "${COMPOSE_PROJECT:?}"

work_dir="${STATE_DIRECTORY:-/var/lib/backline-backup}"
dump="$work_dir/backline.sql"

ping_monitor() {
  [[ -n "${HEALTHCHECK_URL:-}" ]] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null "$HEALTHCHECK_URL$1" 2>/dev/null ||
    echo "monitor not reachable" >&2
}

finish() {
  local status=$?
  rm -f "$dump"
  ping_monitor "/$status"
  exit "$status"
}
trap finish EXIT

find_container() {
  local ids
  ids="$(docker ps -q \
    --filter "label=com.docker.compose.project=$COMPOSE_PROJECT" \
    --filter "label=com.docker.compose.service=$1")"
  if [[ -z "$ids" || "$ids" == *$'\n'* ]]; then
    echo "expected exactly one running $1 container" >&2
    return 1
  fi
  echo "$ids"
}

ping_monitor /start
mkdir -p "$work_dir"

mysql_container="$(find_container mysql)"
backend_container="$(find_container backend)"
storage="$(docker inspect "$backend_container" \
  --format '{{range .Mounts}}{{if eq .Destination "/data/storage"}}{{.Source}}{{end}}{{end}}')"
[[ -d "$storage" ]] || { echo "photo storage not found" >&2; exit 1; }

# shellcheck disable=SC2016
docker exec "$mysql_container" sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump --user=root --single-transaction --quick \
    --routines --triggers --events --set-gtid-purged=OFF "$MYSQL_DATABASE"' >"$dump"
tail -n 1 "$dump" | grep -q '^-- Dump completed' || { echo "incomplete dump" >&2; exit 1; }

restic unlock
restic backup --tag backline "$dump" "$storage"
restic forget --tag backline --group-by host,tags --keep-daily 7 --keep-weekly 4 --prune

if [[ "$(date +%u)" == 7 ]]; then
  restic check --read-data-subset=5%
else
  restic check
fi
