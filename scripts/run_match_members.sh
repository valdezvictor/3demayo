#!/bin/bash
# On EC2 after `git pull`: bash scripts/run_match_members.sh [--create-leads]. Read-only unless the flag is given.
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
python3 scripts/match_members.py "$@"
