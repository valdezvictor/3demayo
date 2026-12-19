#!/bin/bash
# After `git pull` on EC2: migration 015 (brand_contacts), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 015 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/015_brand_contacts.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "brand-contacts API without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/brand-contacts)"
echo "marcas (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
