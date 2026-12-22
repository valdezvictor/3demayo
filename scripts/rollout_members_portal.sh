#!/bin/bash
# After `git pull` on EC2: migration 019 (member favorites), rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 019 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/019_member_favorites.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "member API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/member)"
echo "admin members API signed out (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/members)"
echo "cuenta page (expect 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/cuenta)"
echo "palenques/marcas (expect 200 200): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/palenques) $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/marcas)"
