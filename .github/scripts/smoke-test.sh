#!/usr/bin/env bash
set -euo pipefail

backend_image=$1
frontend_image=$2
name="backline-smoke-$$"
expected=$(jq length backend/src/main/resources/demo/instruments.json)

DB_USER=backline
DB_PASSWORD=$(openssl rand -hex 24)
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -base64 48)
MYSQL_USER=$DB_USER
MYSQL_PASSWORD=$DB_PASSWORD
export DB_USER DB_PASSWORD MYSQL_USER MYSQL_PASSWORD MYSQL_ROOT_PASSWORD JWT_SECRET

finish() {
    status=$?
    if [ "$status" -ne 0 ]; then
        for service in mysql backend frontend; do
            echo "::group::$service logs"
            docker logs --tail 80 "$name-$service" 2>&1 || true
            echo "::endgroup::"
        done
    fi
    docker rm -fv "$name-frontend" "$name-backend" "$name-mysql" >/dev/null 2>&1 || true
    docker network rm "$name" >/dev/null 2>&1 || true
    exit "$status"
}
trap finish EXIT

wait_healthy() {
    for _ in $(seq 90); do
        [ "$(docker inspect -f '{{.State.Running}} {{.State.Health.Status}}' "$name-$1")" = "true healthy" ] && return
        sleep 1
    done
    echo "$1 is not healthy" >&2
    return 1
}

hardened=(--read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --pids-limit 256)

docker network create "$name" >/dev/null

docker run -d --name "$name-mysql" --network "$name" --network-alias mysql \
    -e MYSQL_DATABASE=backline -e MYSQL_USER -e MYSQL_PASSWORD -e MYSQL_ROOT_PASSWORD \
    --health-cmd 'mysqladmin ping -h 127.0.0.1 --silent' --health-interval 2s --health-retries 45 \
    mysql:8.4 >/dev/null
wait_healthy mysql

docker run -d --name "$name-backend" --network "$name" --network-alias backend \
    "${hardened[@]}" --memory 768m -v /data/storage -p 127.0.0.1::8080 \
    -e DB_HOST=mysql -e DB_USER -e DB_PASSWORD -e JWT_SECRET -e DEMO_ENABLED=true \
    --health-interval 2s --health-retries 45 "$backend_image" >/dev/null
docker run -d --name "$name-frontend" --network "$name" \
    "${hardened[@]}" --memory 384m -p 127.0.0.1::3000 \
    -e BACKEND_URL=http://backend:8080 -e DEMO_ENABLED=true \
    --health-interval 2s --health-retries 45 "$frontend_image" >/dev/null
wait_healthy backend
wait_healthy frontend

backend="http://$(docker port "$name-backend" 8080)"
frontend="http://$(docker port "$name-frontend" 3000)"

for _ in $(seq 60); do
    token=$(curl -s -X POST "$backend/api/v1/auth/demo" | jq -r '.accessToken // empty')
    loaded=$(curl -s -H "Authorization: Bearer $token" "$backend/api/v1/equipment" | jq -r '.totalElements // 0')
    [ "$loaded" = "$expected" ] && break
    sleep 1
done
if [ "$loaded" != "$expected" ]; then
    echo "The demo has $loaded instruments instead of $expected" >&2
    exit 1
fi

model=$(jq -r '.[0].equipment.model' backend/src/main/resources/demo/instruments.json)
login=$(curl -fsS "$frontend/login")
home=$(curl -fsS -H "Cookie: __Host-bl_access=$token" "$frontend/")
list=$(curl -fsS -H "Cookie: __Host-bl_access=$token" "$frontend/equipment")
if [[ $login != *"Ver la demo"* || $home != *"Demo de solo lectura"* || $home != *"Sin precio"* || $list != *"$model"* ]]; then
    echo "The frontend does not show the demo" >&2
    exit 1
fi

echo "The images work together: $loaded demo instruments"
