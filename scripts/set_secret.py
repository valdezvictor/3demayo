#!/usr/bin/env python3
"""Store one AI setting for 3demayo-web. The value arrives on stdin (never argv). Prints names and status codes, never the value.
Cleans paste artifacts, checks the format, and for API keys/model names asks the provider before saving."""
import json, os, re, shutil, sys, time, urllib.request, urllib.error

NAME = sys.argv[1] if len(sys.argv) > 1 else ""
ENV = os.environ.get("ENV_FILE", "/opt/3demayo/web/.env.local")
ECO = os.environ.get("ECO_FILE", "/opt/3demayo/ecosystem.config.json")
NO_NET = os.environ.get("NO_NET") == "1"
RULES = {
    "ANTHROPIC_API_KEY": r"sk-ant-[A-Za-z0-9_\-]{20,}",
    "GEMINI_API_KEY": r"[A-Za-z0-9_\-\.]{20,}",
    "ANTHROPIC_MODEL": r"[A-Za-z0-9_.\-:]{3,80}",
    "GEMINI_MODEL": r"[A-Za-z0-9_.\-:]{3,80}",
    "ADMIN_EMAILS": r"[^@\s,]+@[^@\s,]+\.[^@\s,]+(,[^@\s,]+@[^@\s,]+\.[^@\s,]+)*",
    "MAIL_FROM": r"([^<>@\n]{1,60} <)?[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+>?",
    "SITE_URL": r"https://[A-Za-z0-9.\-]+",
    "INVITE_POSTAL_ADDRESS": r"[A-Za-z0-9 ,.#\-/']{10,160}",
}
if NAME not in RULES: sys.exit("Allowed names: " + " ".join(RULES))

raw = sys.stdin.read()
v = re.sub(r"\x1b\[[0-9;?]*[ -/]*[@-~]", "", raw)          # bracketed-paste and other escape sequences
v = re.sub(r"[\x00-\x1f\x7f]", "", v).strip().strip("\"'").strip()
removed = len(raw) - len(v)
if removed > 0: print("cleaned %d stray character(s) out of the pasted value" % removed)
if not re.fullmatch(RULES[NAME], v):
    sys.exit("That does not look like a valid %s (length %d after cleaning). Nothing was saved." % (NAME, len(v)))

def http(url, headers):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=15) as r: return r.status
    except urllib.error.HTTPError as e: return e.code
    except Exception: return None

def env_value(k):
    m = re.search(r"^%s=(.*)$" % k, open(ENV).read() if os.path.exists(ENV) else "", re.M)
    return m.group(1).strip() if m else None

if not NO_NET:
    if NAME == "ANTHROPIC_API_KEY":
        s = http("https://api.anthropic.com/v1/models?limit=1", {"x-api-key": v, "anthropic-version": "2023-06-01"})
        if s == 200: print("Anthropic accepted the key (HTTP 200)")
        elif s in (401, 403): sys.exit("Anthropic REJECTED this key (HTTP %s). Check it is the current, un-revoked key. Nothing was saved." % s)
        else: print("WARNING: could not confirm the key with Anthropic (status %s); saving anyway" % s)
    elif NAME == "GEMINI_API_KEY":
        s = http("https://generativelanguage.googleapis.com/v1beta/models?pageSize=1", {"x-goog-api-key": v})
        if s == 200: print("Google accepted the key (HTTP 200)")
        elif s in (400, 401, 403): sys.exit("Google REJECTED this key (HTTP %s). Nothing was saved." % s)
        else: print("WARNING: could not confirm the key with Google (status %s); saving anyway" % s)
    elif NAME == "GEMINI_MODEL":
        k = env_value("GEMINI_API_KEY")
        if k:
            s = http("https://generativelanguage.googleapis.com/v1beta/models/%s" % v, {"x-goog-api-key": k})
            if s == 200: print("Gemini model name exists for your key (HTTP 200)")
            elif s == 404: sys.exit("Your key cannot see a model called %s (HTTP 404). Use a name from the model list, without the models/ prefix. Nothing was saved." % v)
            else: print("WARNING: could not confirm the model name (status %s); saving anyway" % s)

bk = "/root/secret_%s" % time.strftime("%Y%m%d%H%M%S")
os.makedirs(bk, mode=0o700, exist_ok=True)
for f in (ENV, ECO):
    if os.path.exists(f): shutil.copy2(f, bk)
t = open(ENV).read() if os.path.exists(ENV) else ""
line = "%s=%s" % (NAME, v)
if re.search(r"^%s=" % re.escape(NAME), t, re.M): t = re.sub(r"^%s=.*$" % re.escape(NAME), lambda m: line, t, flags=re.M)
else: t = (t.rstrip("\n") + "\n" if t else "") + line + "\n"
open(ENV, "w").write(t)
eco = json.load(open(ECO)); apps = eco["apps"] if isinstance(eco, dict) else eco
app = next(a for a in apps if a.get("name") == "3demayo-web"); app.setdefault("env", {})[NAME] = v
json.dump(eco, open(ECO, "w"), indent=2)
print("saved %s (%d characters) to .env.local and ecosystem; backup in %s" % (NAME, len(v), bk))
