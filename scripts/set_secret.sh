#!/bin/bash
# Run inside an SSM session on the EC2 box (so the value never passes through chat or shell history):
#   sudo bash /opt/3demayo/web/scripts/set_secret.sh ANTHROPIC_API_KEY
# Prompts for the value with no echo, writes it to .env.local and the 3demayo-web block of ecosystem.config.json.
# Prints only the variable name, never the value.
set -e
NAME="$1"
case "$NAME" in
  ANTHROPIC_API_KEY|GEMINI_API_KEY|ANTHROPIC_MODEL|GEMINI_MODEL) ;;
  *) echo "Allowed names: ANTHROPIC_API_KEY GEMINI_API_KEY ANTHROPIC_MODEL GEMINI_MODEL"; exit 1 ;;
esac
read -rs -p "Value for $NAME (hidden): " VALUE; echo
[ -n "$VALUE" ] || { echo "Empty value, nothing changed"; exit 1; }
export NAME VALUE
python3 - <<'PY'
import json, os, re, shutil, time
name, val = os.environ["NAME"], os.environ["VALUE"]
if "\n" in val or "\r" in val: raise SystemExit("Value must be a single line")
ENV, ECO = "/opt/3demayo/web/.env.local", "/opt/3demayo/ecosystem.config.json"
bk = "/root/secret_%s" % time.strftime("%Y%m%d%H%M%S"); os.makedirs(bk, mode=0o700, exist_ok=True)
for f in (ENV, ECO):
    if os.path.exists(f): shutil.copy2(f, bk)
t = open(ENV).read() if os.path.exists(ENV) else ""
line = "%s=%s" % (name, val)
t = re.sub(r"^%s=.*$" % re.escape(name), lambda m: line, t, flags=re.M) if re.search(r"^%s=" % re.escape(name), t, re.M) else (t.rstrip("\n") + "\n" if t else "") + line + "\n"
open(ENV, "w").write(t)
eco = json.load(open(ECO)); apps = eco["apps"] if isinstance(eco, dict) else eco
app = next(a for a in apps if a.get("name") == "3demayo-web"); app.setdefault("env", {})[name] = val
json.dump(eco, open(ECO, "w"), indent=2)
print("set %s in .env.local and ecosystem (backup in %s)" % (name, bk))
PY
unset VALUE
echo "Restart to apply:  pm2 restart /opt/3demayo/ecosystem.config.json --only 3demayo-web --update-env"
