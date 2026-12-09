#!/usr/bin/env bash
# Upsert guest-demo env on the live bluearm-api container and recreate it
# from the current image (no rebuild). Safe to re-run.
set -euo pipefail

CONTAINER_NAME="${1:-bluearm-api}"
ENV_FILE="/tmp/${CONTAINER_NAME}.env"
ENV_BAK="/tmp/${CONTAINER_NAME}.env.bak"
HEALTH_URL="http://127.0.0.1:8080/health"

if ! docker inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
  echo "container $CONTAINER_NAME not found"
  exit 1
fi

docker inspect "$CONTAINER_NAME" --format '{{range .Config.Env}}{{println .}}{{end}}' > "$ENV_FILE"
cp -f "$ENV_FILE" "$ENV_BAK"

upsert() {
  local key="$1" val="$2"
  grep -v "^${key}=" "$ENV_FILE" > "${ENV_FILE}.tmp" || true
  printf '%s=%s\n' "$key" "$val" >> "${ENV_FILE}.tmp"
  mv "${ENV_FILE}.tmp" "$ENV_FILE"
}

upsert SAMPLE_DATA_ENGINE_ENABLED true
# Keep SAMPLE_GUARD off until role grants are verified on the live pooler login.
upsert SAMPLE_GUARD_ENABLED false
upsert GUEST_DEMO_ENABLED true
upsert GUEST_SESSION_MODE server
upsert GUEST_POOL_SIZE 5
upsert GUEST_POOL_GLOBAL_CAP_HR 60
upsert GUEST_POOL_INDUSTRY retail
# Captcha optional until real Cloudflare Turnstile keys are set.
# Leave TURNSTILE_* unset so API skips captcha (matches turnstile_required=false).

cp -f "$ENV_FILE" "$ENV_BAK"

IMAGE_ID="$(docker inspect "$CONTAINER_NAME" --format '{{.Image}}')"
echo "Recreating $CONTAINER_NAME from $IMAGE_ID with guest-demo flags..."

docker stop "$CONTAINER_NAME"
docker rm -f "$CONTAINER_NAME"
docker run -d \
  --name "$CONTAINER_NAME" \
  --restart unless-stopped \
  --env-file "$ENV_FILE" \
  -p 8080:8080 \
  "$IMAGE_ID"

health_code="000"
for _ in $(seq 1 30); do
  health_code="$(curl -sS -o /dev/null -w '%{http_code}' "$HEALTH_URL" 2>/dev/null || echo 000)"
  if [ "$health_code" = "200" ]; then
    break
  fi
  sleep 2
done
echo "HEALTH_CODE=$health_code"
if [ "$health_code" != "200" ]; then
  docker logs "$CONTAINER_NAME" --tail 80 || true
  exit 1
fi

echo "Guest-demo env keys present:"
grep -E '^(SAMPLE_DATA_ENGINE_ENABLED|SAMPLE_GUARD_ENABLED|GUEST_DEMO_ENABLED|GUEST_SESSION_MODE|GUEST_POOL_)=' "$ENV_FILE" || true

# Warm the pool if DEMO_JOB_SECRET is set
if grep -q '^DEMO_JOB_SECRET=.' "$ENV_FILE"; then
  SECRET="$(grep '^DEMO_JOB_SECRET=' "$ENV_FILE" | head -1 | cut -d= -f2-)"
  echo "Calling pool-refill..."
  curl -sS -X POST "http://127.0.0.1:8080/api/v1/demo/jobs/pool-refill" \
    -H "X-Demo-Job-Secret: ${SECRET}" \
    -H "Content-Type: application/json" | head -c 2000
  echo
else
  echo "DEMO_JOB_SECRET missing on container — skip pool-refill (set it then re-run refill)."
fi

echo "DONE"
