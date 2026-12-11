import json, os, re, secrets, shutil, sys, time
ENV = os.environ.get("ENV_FILE", "/opt/3demayo/web/.env.local")
ECO = os.environ.get("ECO_FILE", "/opt/3demayo/ecosystem.config.json")
PWFILE = os.environ.get("PW_FILE", "/root/3demayo_admin_password.txt")
APP = "3demayo-web"
KEYS = ["ADMIN_PASSWORD", "ADMIN_SESSION_SECRET"]

env_text = open(ENV).read() if os.path.exists(ENV) else ""
eco = json.load(open(ECO))
apps = eco["apps"] if isinstance(eco, dict) else eco
app = next((a for a in apps if a.get("name") == APP), None)
if app is None:
    sys.exit("ABORT: app %s not found in ecosystem file; nothing changed" % APP)
app.setdefault("env", {})

def from_env(name):
    m = re.search(r"^%s=(.*)$" % name, env_text, re.M)
    return m.group(1).strip().strip("\"'") if m else None

stamp = time.strftime("%Y%m%d%H%M%S")
bk = "/root/admin_auth_%s" % stamp
os.makedirs(bk, exist_ok=True)
if os.path.exists(ENV): shutil.copy2(ENV, bk)
shutil.copy2(ECO, bk)

generated = False
changed = []
for k in KEYS:
    val = from_env(k) or app["env"].get(k)
    if not val:
        if k == "ADMIN_PASSWORD":
            val = secrets.token_urlsafe(15); generated = True
        else:
            val = secrets.token_hex(32)
    if from_env(k) != val:
        env_text = (env_text.rstrip("\n") + "\n" if env_text else "") + "%s=%s\n" % (k, val)
        changed.append(k + " -> .env.local")
    if app["env"].get(k) != val:
        app["env"][k] = val
        changed.append(k + " -> ecosystem")
    if k == "ADMIN_PASSWORD" and generated:
        fd = os.open(PWFILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as f: f.write(val + "\n")

open(ENV, "w").write(env_text)
json.dump(eco, open(ECO, "w"), indent=2)
print("backup:", bk)
print("set:", ", ".join(changed) if changed else "nothing (both already present in both files)")
print("ADMIN_PASSWORD was generated and saved to %s (root only)" % PWFILE if generated else "ADMIN_PASSWORD already existed; kept")
