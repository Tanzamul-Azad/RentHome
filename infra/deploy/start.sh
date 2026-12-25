#!/usr/bin/env bash
# Builds and starts the whole site on this machine, the first time and every time after.
#   infra/deploy/start.sh bharaghor.duckdns.org            the site, with an empty database
#   infra/deploy/start.sh bharaghor.duckdns.org --sample   and the example places, for a preview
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

compose() { docker compose -f compose.prod.yaml --env-file .env "$@"; }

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
echo "Running at https://$(sed -n 's/^SITE_DOMAIN=//p' .env)"
