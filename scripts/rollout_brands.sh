#!/bin/bash
# After `git pull` on EC2: apply migration 010 (additive) BEFORE building, because the public routes select the new columns.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 010 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/010_brands.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
for p in /marcas /en/marcas /api/marcas "/api/marcas?q=melate" /marcas/no-such-brand; do echo "$p -> $(curl -s -o /dev/null -w '%{http_code}' "http://localhost:3003$p")"; done
echo "brands visible: $(curl -s http://localhost:3003/api/marcas | python3 -c "import json,sys; print(json.load(sys.stdin)['total'])")"
echo "private fields in public brand JSON (expect none): $(curl -s http://localhost:3003/api/marcas | grep -ciE 'contact_email|contact_phone|us_importer|link_note' )"
