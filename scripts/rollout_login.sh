#!/bin/bash
# After `git pull` on EC2: migration 013 (login links), rebuild, report whether email sign-in is ready. Prints no secrets.
set -o pipefail
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
echo "== migration 013 =="
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f db/migrations/013_login_tokens.sql 2>&1 | grep -v NOTICE || { echo "MIGRATION FAILED, nothing built"; exit 1; }
echo "== installing dependencies (new: @aws-sdk/client-ses) =="
npm ci --no-audit --no-fund 2>&1 | tail -3 || { echo "NPM CI FAILED, nothing built"; exit 1; }
bash scripts/rebuild.sh
echo "== email sign-in settings (names only) =="
for k in MAIL_FROM ADMIN_EMAILS SITE_URL; do
  if grep -q "^$k=." .env.local; then echo "$k: set"; else echo "$k: NOT SET"; fi
done
FROM=$(grep '^MAIL_FROM=' .env.local | head -1 | cut -d= -f2- | sed 's/.*<//; s/>.*//' | tr -d "\"'")
if [ -n "$FROM" ] && command -v aws >/dev/null; then
  echo "SES identity status for the sender: $(aws ses get-identity-verification-attributes --identities "$FROM" --region us-west-1 --query "VerificationAttributes.\"$FROM\".VerificationStatus" --output text 2>&1 | tail -1)"
  echo "SES sending quota: $(aws ses get-send-quota --region us-west-1 --query '[Max24HourSend]' --output text 2>&1 | tail -1) (200 means still in sandbox: can only mail verified addresses)"
fi
echo "request link, bad email (expect 400): $(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"email":"x"}' http://localhost:3003/api/auth/request)"
echo "verify with junk token (expect 410): $(curl -s -o /dev/null -w '%{http_code}' 'http://localhost:3003/auth/verify?token=abc')"
