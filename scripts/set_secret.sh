#!/bin/bash
# Run inside an SSM session on the EC2 box so the value never touches chat or the command line:
#   sudo bash /opt/3demayo/web/scripts/set_secret.sh ANTHROPIC_API_KEY
# Prompts with hidden input, cleans and checks the value, tests keys with the provider, then saves it.
# Prints only names, lengths and status codes.
set -e
NAME="$1"
[ -n "$NAME" ] || { echo "Usage: set_secret.sh ANTHROPIC_API_KEY|GEMINI_API_KEY|ANTHROPIC_MODEL|GEMINI_MODEL"; exit 1; }
read -rs -p "Value for $NAME (hidden): " VALUE; echo
[ -n "$VALUE" ] || { echo "Empty value, nothing changed"; exit 1; }
printf '%s' "$VALUE" | python3 -I "$(dirname "$0")/set_secret.py" "$NAME"
unset VALUE
echo "Restart to apply:  sudo pm2 restart /opt/3demayo/ecosystem.config.json --only 3demayo-web --update-env"
