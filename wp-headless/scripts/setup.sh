#!/usr/bin/env bash
# Bootstrap the Headless WordPress backend and import English content seed.
# Run from wp-headless/: bash scripts/setup.sh
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ ! -f .env ]; then
  cp .env.example .env
  echo "[setup] Created .env from .env.example — edit passwords before production use."
fi

docker compose up -d
echo "[setup] Waiting for database connection..."
until docker compose exec -T wordpress wp db check --allow-root >/dev/null 2>&1; do
  sleep 3
done

if ! docker compose exec -T wordpress wp core is-installed --allow-root >/dev/null 2>&1; then
  echo "[setup] Installing WordPress core..."
  docker compose exec -T wordpress wp core install \
    --url="${WP_HOME:-http://localhost:8080}" \
    --title="Tianshang Export | Headless CMS" \
    --admin_user="${WP_ADMIN_USER:-admin}" \
    --admin_password="${WP_ADMIN_PASSWORD:-change_me_admin}" \
    --admin_email="${WP_ADMIN_EMAIL:-admin@example.com}" \
    --skip-email --allow-root
fi

if ! docker compose exec -T wordpress wp plugin is-active wp-graphql --allow-root >/dev/null 2>&1; then
  echo "[setup] Installing WPGraphQL..."
  docker compose exec -T wordpress wp plugin install wp-graphql --activate --allow-root
fi

docker compose exec -T wordpress wp rewrite structure '/%postname%/' --hard --allow-root
docker compose cp content-seed wordpress:/var/www/html/wp-content/content-seed
docker compose cp scripts/import-seed.php wordpress:/tmp/import-seed.php
echo "[setup] Importing content seed..."
docker compose exec -T wordpress wp eval-file /tmp/import-seed.php --allow-root

echo "[setup] Done. WP Admin: ${WP_HOME:-http://localhost:8080}/wp-admin/"
echo "[setup] GraphQL endpoint: ${WP_HOME:-http://localhost:8080}/graphql"
