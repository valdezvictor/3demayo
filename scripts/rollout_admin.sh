#!/bin/bash
# Run on the EC2 box after `git pull`. Applies migration 004 + seed, makes sure admin login is configured,
# builds, restarts 3demayo-web and smoke-tests. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
BASE=http://localhost:3003

export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")

echo "== migration 004 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/004_research_leads.sql 2>&1 | grep -v NOTICE | tail -4 || { echo "MIGRATION FAILED, stopping"; exit 1; }
echo "== seed leads =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/seeds/001_research_leads.sql 2>&1 | tail -6 || { echo "SEED FAILED, stopping"; exit 1; }

echo "== admin login settings =="
python3 scripts/admin_env.py || { echo "ADMIN ENV SETUP FAILED, stopping"; exit 1; }

echo "== build =="
npm run build > /tmp/build.log 2>&1 || { tail -40 /tmp/build.log; echo "BUILD FAILED (site still serving the previous build)"; exit 1; }
tail -3 /tmp/build.log
mkdir -p .next/standalone/.next
cp -rf .next/static .next/standalone/.next/static
cp -rf public .next/standalone/public
rm -rf .next/cache/fetch-cache .next/standalone/.next/cache/fetch-cache
chmod -R a+rX .next public

echo "== restart =="
pm2 restart /opt/3demayo/ecosystem.config.json --only 3demayo-web --update-env 2>&1 | tail -2
pm2 save >/dev/null 2>&1
sleep 8

echo "== public pages (expect 200) =="
for u in / /palenques /maestras /api/palenques /sitemap.xml; do echo "$u -> $(curl -s -o /dev/null -w '%{http_code}' $BASE$u)"; done

echo "== admin API without login (expect 401 each) =="
for u in /api/admin/contacts /api/admin/research-leads "/api/admin/facility-search?q=ab" /api/admin/leads /api/admin/visitantes /api/admin/agaves /api/admin/palenques /api/admin/newsletter; do
  echo "$u -> $(curl -s -o /dev/null -w '%{http_code}' "$BASE$u")"
done
echo "forged old-style cookie (expect 401): $(curl -s -o /dev/null -w '%{http_code}' -H 'Cookie: dm_admin_session=authenticated' $BASE/api/admin/contacts)"

echo "== admin page state =="
body=$(curl -s $BASE/admin/contacts)
if echo "$body" | grep -q "Admin is locked"; then echo "LOCKED: login settings were not picked up by the running app"
elif echo "$body" | grep -q "Panel de Administraci"; then echo "OK: login screen is showing"
else echo "UNEXPECTED admin page, check manually"; fi

echo "== public APIs leak no contact fields (expect 0) =="
for u in /api/palenques /api/maestras /api/agaves; do
  echo "$u -> $(curl -s $BASE$u | grep -c -i -E 'contact_email|whatsapp|facebook_url|instagram_handle')"
done
