#!/usr/bin/env bash
# Builds and starts the whole site on this machine, the first time and every time after.
#   infra/deploy/start.sh findspace.duckdns.org            the site, with an empty database
#   infra/deploy/start.sh findspace.duckdns.org --sample   and the example places, for a preview
# The first run writes infra/deploy/.env with new random secrets; later runs keep it.
set -euo pipefail
cd "$(dirname "$0")"

domain=${1:-}
if [ ! -f .env ]; then
  [ -n "$domain" ] || { echo "Give the site's address: start.sh name.duckdns.org" >&2; exit 1; }
  random() { openssl rand -hex "$1"; }
  (
    umask 077
    sed -e "s|^SITE_DOMAIN=.*|SITE_DOMAIN=$domain|" \
      -e "s|^DJANGO_SECRET_KEY=.*|DJANGO_SECRET_KEY=$(random 40)|" \
      -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(random 24)|" \
      -e "s|^ADMIN_PATH=.*|ADMIN_PATH=staff-$(random 6)/|" \
      .env.example > .env
  )
fi

files=(-f compose.prod.yaml)
if grep -q '^SITE_STAGE=live$' .env; then
  files+=(-f compose.recovery.yaml)
  recovery=$(sed -n 's/^RECOVERY_ROOT=//p' .env)
  mountpoint -q "$recovery" && test -f "$recovery/.remote-ready" && test -d "$recovery/wal" || {
    echo 'Mount the protected recovery target before a live release.' >&2
    exit 1
  }
  [[ "${2:-}" != --sample ]] || { echo 'Sample data is disabled on live.' >&2; exit 1; }
fi
compose() { docker compose "${files[@]}" --env-file .env "$@"; }
compose config --quiet

compose up -d --build --remove-orphans
echo "Waiting for the API..."
healthy="fetch('http://api:8000/v1/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
for attempt in $(seq 60); do
  compose exec -T web node -e "$healthy" && break
  [ "$attempt" -lt 60 ] || { compose logs --tail 60 api; exit 1; }
  sleep 3
done

if [ "${2:-}" = --sample ]; then
  compose exec -T api python manage.py seed_sample --allow-production
  compose exec -T api python manage.py rebuild_search
fi
for attempt in $(seq 60); do
  if compose exec -T web node -e "fetch('http://web:3000/en').then(r=>process.exit(r.ok?0:1))" &&
     compose exec -T worker celery -A config inspect ping --timeout 4 | grep pong >/dev/null &&
     compose exec -T api python manage.py release_health &&
     compose exec -T backup sh -ec 'test -s /backups/latest && test "$(($(date +%s) - $(cat /backups/latest)))" -lt 900'; then
    break
  fi
  [ "$attempt" -lt 60 ] || { echo 'Release readiness failed' >&2; exit 1; }
  sleep 3
done
echo "Running at https://$(sed -n 's/^SITE_DOMAIN=//p' .env)"
