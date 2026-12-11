#!/bin/bash
# Run on the EC2 box after `git pull`: rebuild, restart 3demayo-web, smoke-test. No database or env changes.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
npm run build > /tmp/build.log 2>&1 || { tail -40 /tmp/build.log; echo "BUILD FAILED (site still serving the previous build)"; exit 1; }
tail -3 /tmp/build.log
mkdir -p .next/standalone/.next
cp -rf .next/static .next/standalone/.next/static
cp -rf public .next/standalone/public
rm -rf .next/cache/fetch-cache .next/standalone/.next/cache/fetch-cache
chmod -R a+rX .next public
pm2 restart /opt/3demayo/ecosystem.config.json --only 3demayo-web --update-env 2>&1 | tail -2
pm2 save >/dev/null 2>&1
sleep 8
for u in / /palenques /maestras /api/palenques /sitemap.xml; do echo "$u -> $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003$u)"; done
echo "admin api without login (expect 401): $(curl -s -o /dev/null -w '%{http_code}' http://localhost:3003/api/admin/contacts)"
