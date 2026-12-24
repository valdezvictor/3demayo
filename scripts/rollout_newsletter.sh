#!/bin/bash
# After `git pull` on EC2: migration 021 (newsletter sends), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 021 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/021_newsletter_sends.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "admin newsletter API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/newsletter-send)"
echo "unsubscribe page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/boletin/baja)"
echo "unsubscribe bad token (expect 400): $(curl -s -o /dev/null -w '%{http_code}' -X POST 'http://localhost:3003/api/boletin/baja?t=bad')"
echo "palenques/marcas/en (expect 200 200 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/palenques) $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas) $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/en)"
