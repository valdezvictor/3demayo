#!/bin/bash
# After `git pull` on EC2: apply migration 007 (additive) BEFORE building, because the public API
# routes now select facilities.profile_mode. Then rebuild, restart and smoke-test. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 007 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/007_profile_mode.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "== public API still answers =="
echo "/api/palenques total: $(curl -s http://localhost:3003/api/palenques | python3 -c 'import json,sys; print(json.load(sys.stdin)["total"])')"
echo "/api/palenques/palenque-real-minero website present: $(curl -s http://localhost:3003/api/palenques/palenque-real-minero | python3 -c 'import json,sys; d=json.load(sys.stdin); print(bool(d.get("website")), d.get("profile_mode"))')"
echo "/api/maestras -> $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/maestras)"
echo "/api/agaves -> $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/agaves)"
echo "profile endpoint without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -X PATCH -H 'content-type: application/json' -d '{}' http://localhost:3003/api/admin/facility-profile)"
