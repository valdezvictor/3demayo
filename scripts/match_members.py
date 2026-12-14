#!/usr/bin/env python3
"""Compare the Sistema-Producto company list with the registry's Oaxaca listings.

Default: read-only report (prints, and writes /root/members_match.csv). Nothing is written to the database.
--create-leads: queue the mezcal-active companies with NO match as research leads (idempotent via lead_key).
Run on the EC2 box from /opt/3demayo/web. Standard library only; talks to Postgres through psql.
"""
import csv, difflib, io, os, re, subprocess, sys, unicodedata

CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "db", "research", "sistema_producto_companies.csv")
LEGAL = {"sa", "de", "cv", "spr", "rl", "mi", "sc", "ac", "sapi", "s", "c", "r", "l", "y", "e", "la", "el", "los", "las", "del", "al", "en", "sociedad", "rural", "responsabilidad", "limitada", "capital", "variable", "micro", "industria"}
GENERIC = {"mezcal", "mezcales", "mezcalera", "mezcalero", "mezcaleros", "casa", "destilados", "destilado", "agave", "agaves", "palenque", "vinata", "fabrica", "productores", "productor", "comercializadora", "produccion", "tradicional", "artesanal", "organica", "grupo", "empresa", "maguey", "magueyes", "oaxaca", "oaxaqueno", "oaxaquena", "bebidas", "artesanales", "unidos", "union"}


def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def tokens(name):
    s = re.sub(r"[^a-z0-9 ]+", " ", strip_accents(name or "").lower())
    toks = [t for t in s.split() if t not in LEGAL]
    distinct = [t for t in toks if t not in GENERIC and len(t) > 1]
    return distinct or toks


def muni(m):
    s = re.sub(r"[^a-z ]+", " ", strip_accents(m or "").lower())
    return re.sub(r"\b(santiago|san|santa|santo|de|del|la|el)\b", " ", s).split()


def load_companies():
    with open(CSV_PATH, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def load_facilities():
    sql = ("SELECT id, name, coalesce(municipality,''), coalesce(array_to_string(brand_labels, '|'),'') "
           "FROM facilities WHERE state ILIKE 'oaxaca' AND duplicate_of IS NULL")
    out = subprocess.run(["psql", os.environ["DATABASE_URL"], "-X", "-v", "ON_ERROR_STOP=1", "-c", f"\\copy ({sql}) TO STDOUT WITH CSV"],
                         capture_output=True, text=True, check=True).stdout
    rows = []
    for r in csv.reader(io.StringIO(out)):
        rows.append({"id": r[0], "name": r[1], "municipality": r[2], "brands": [b for b in r[3].split("|") if b]})
    return rows


def best_match(company, facilities):
    ct = tokens(company["company"])
    cm = set(muni(company["municipality"]))
    best = None
    for f in facilities:
        for label in [f["name"]] + f["brands"]:
            ft = tokens(label)
            shared = set(ct) & set(ft)
            ratio = difflib.SequenceMatcher(None, " ".join(ct), " ".join(ft)).ratio()
            same_muni = bool(cm & set(muni(f["municipality"])))
            if same_muni and (shared or ratio >= 0.75):
                kind = "likely"
            elif ratio >= 0.85 or len(shared) >= 2:
                kind = "possible"
            else:
                continue
            score = (kind == "likely", len(shared), ratio)
            if best is None or score > best[0]:
                best = (score, kind, f, label)
    return best


def is_mezcal(company):
    return "MEZCAL" in company["activity"].upper()


def sql_quote(s):
    return "'" + s.replace("'", "''") + "'"


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", strip_accents(s).lower()).strip("-")[:60]


def main():
    create = "--create-leads" in sys.argv
    companies = load_companies()
    facilities = load_facilities()
    print(f"companies in file: {len(companies)}   Oaxaca listings in registry: {len(facilities)}")
    results = []
    for c in companies:
        m = best_match(c, facilities)
        results.append((c, m))

    likely = [(c, m) for c, m in results if m and m[1] == "likely"]
    possible = [(c, m) for c, m in results if m and m[1] == "possible"]
    none = [(c, None) for c, m in results if not m]
    print(f"\nLIKELY match (same municipality, similar name): {len(likely)}")
    for c, m in likely:
        print(f"  {c['company'][:44]:44} | {c['municipality'][:20]:20} <-> #{m[2]['id']} {m[2]['name'][:34]} ({m[3][:24]})")
    print(f"\nPOSSIBLE (name similar, other municipality): {len(possible)}")
    for c, m in possible:
        print(f"  {c['company'][:44]:44} | {c['municipality'][:20]:20} <-> #{m[2]['id']} {m[2]['name'][:34]} [{m[2]['municipality'][:16]}]")
    unmatched_mz = [(c, m) for c, m in none if is_mezcal(c)]
    unmatched_other = [(c, m) for c, m in none if not is_mezcal(c)]
    print(f"\nNO match, makes/bottles mezcal: {len(unmatched_mz)}   (lead candidates)")
    for c, _ in unmatched_mz:
        print(f"  {c['company'][:52]:52} | {c['municipality'][:24]}")
    print(f"\nNO match, trade only (commercializer, no mezcal production): {len(unmatched_other)}  (not queued)")

    with open("/root/members_match.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["company", "municipality", "activity", "result", "listing_id", "listing_name", "matched_on"])
        for c, m in results:
            w.writerow([c["company"], c["municipality"], c["activity"], m[1] if m else "none", m[2]["id"] if m else "", m[2]["name"] if m else "", m[3] if m else ""])
    print("\nfull table: /root/members_match.csv")

    if not create:
        print("\n(read-only: nothing written. Re-run with --create-leads to queue the lead candidates.)")
        return
    values = []
    for c, _ in unmatched_mz:
        key = f"sp-{slug(c['company'])}-{slug(c['municipality'])}"[:120]
        title = f"New producer: {c['company'].title()} ({c['municipality'].title()}, Oaxaca)"
        note = (f"From the public Sistema-Producto Maguey-Mezcal member list (gob.mx). Activity: {c['activity'].lower()}. "
                "Membership is not certification and not yet a listing. Find its brand, its own site or Facebook page, then link or create the listing.")
        values.append(f"({sql_quote(key)}, {sql_quote(title)}, 'other', {sql_quote(note)}, 'claude')")
    sql = ("BEGIN;\nINSERT INTO research_leads (lead_key, title, lead_type, note, created_by) VALUES\n" + ",\n".join(values) +
           "\nON CONFLICT (lead_key) DO NOTHING;\nSELECT count(*) AS leads_now FROM research_leads;\nCOMMIT;\n")
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-X", "-v", "ON_ERROR_STOP=1"], input=sql, capture_output=True, text=True)
    print(r.stdout[-400:], r.stderr[-400:])
    if r.returncode:
        sys.exit(1)


if __name__ == "__main__":
    main()
