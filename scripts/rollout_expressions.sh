#!/bin/bash
# After `git pull` on EC2: create the uploads folder (outside the app, so rebuilds never touch it), apply migration 011, rebuild, smoke-test.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
mkdir -p /opt/3demayo/uploads/brands && chmod 755 /opt/3demayo/uploads /opt/3demayo/uploads/brands && echo "uploads folder: ok"
echo "== migration 011 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/011_brand_expressions.sql 2>&1 || { echo "MIGRATION FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
for p in /marcas /api/marcas /media/brands/nothing.webp; do echo "$p -> $(curl -s -o /dev/null -w '%{http_code}' "http://localhost:3003$p")"; done
echo "expression upload without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -X POST http://localhost:3003/api/admin/brands/expression-image)"
echo "private fields in public brand JSON (expect 0): $(curl -s http://localhost:3003/api/marcas/alipus | grep -ciE 'permission|contact_email|us_importer')"
