#!/usr/bin/env python3
"""Match the Gemini brand list (db/research/mezcal_brands_gemini_20261216.csv) against the registry.

Default: read-only report (prints, writes /root/brands_match.csv). Nothing is written to the database.
--create-leads: queue what the registry does not have yet, as research leads (idempotent via lead_key):
    * single-palenque brands in states other than Oaxaca with no match
    * maestros behind multi-village bottlers (one lead per maestro and municipality, listing all their brands)
  add --include-oaxaca-singles to also queue unmatched single-palenque brands in Oaxaca.
The file is a LEAD list: its URLs are aggregator pages and press, not proof. Nothing here is a fact about a palenque.
Run on the EC2 box from /opt/3demayo/web. Standard library only; talks to Postgres through psql.
"""
import csv, collections, difflib, io, os, re, subprocess, sys
from urllib.parse import urlparse
from match_members import strip_accents, tokens, muni, sql_quote, slug

CSV_PATH = os.path.join(os.path.dirname(__file__), "..", "db", "research", "mezcal_brands_gemini_20261216.csv")
STATES = {"aguascalientes", "durango", "estado de mexico", "guanajuato", "guerrero", "michoacan", "morelos", "oaxaca", "puebla", "san luis potosi", "tamaulipas", "zacatecas"}
NOT_PERSON = {"ensamble", "ancestral", "tobala", "mezcal", "mezcales", "vida", "vinata", "solar", "unicos", "unico", "orejon", "logoche", "lachigui", "sola", "vega", "durango", "tamaulipas", "zacatecas", "puebla", "michoacan", "guerrero"}
AGGREGATORS = ("mezcalreviews.com", "mezcalistas.com", "facebook.com", "instagram.com", "tripadvisor", "wikipedia.org", "youtube.com", "google.com", "mezcal.report")


def norm(s):
    return re.sub(r"[^a-z0-9 ]+", " ", strip_accents(s or "").lower()).strip()


def person_of(maestro, municipality, state):
    """The maestro's name if the field holds one, else None (region, expression or village names are not people)."""
    m = (maestro or "").strip()
    if not m:
        return None
    inner = re.search(r"\(([^)]+)\)", m)
    cand = inner.group(1) if inner else m
    cand = re.split(r"\s+-\s+", cand)[0].strip()
    words = [w for w in re.split(r"[\s/&]+", cand) if w]
    nw = [norm(w) for w in words]
    if not words or len(words) > 6:
        return None
    if norm(cand) in STATES or norm(cand) == norm(municipality) or norm(cand) == norm(state):
        return None
    if any(w in NOT_PERSON for w in nw) or any(re.search(r"\d", w) for w in nw):
        return None
    if not all(w[0].isupper() for w in words if w.lower() not in ("de", "del", "la", "y", "el", "los")):
        return None
    return cand


def clean_url(u):
    u = (u or "").strip()
    if not u:
        return None, None
    if not re.match(r"^https?://", u, re.I):
        u = "https://" + u
    p = urlparse(u)
    generic = (p.path or "/") in ("", "/") and not p.query
    host = (p.netloc or "").lower().replace("www.", "")
    if generic and any(a in host for a in AGGREGATORS):
        return None, host      # a bare aggregator homepage proves nothing
    return u, host


def load_facilities():
    sql = ("SELECT id, name, coalesce(municipality,''), coalesce(state,''), coalesce(array_to_string(brand_labels, '|'),'') "
           "FROM facilities WHERE duplicate_of IS NULL")
    out = subprocess.run(["psql", os.environ["DATABASE_URL"], "-X", "-v", "ON_ERROR_STOP=1", "-c", f"\\copy ({sql}) TO STDOUT WITH CSV"],
                         capture_output=True, text=True, check=True).stdout
    return [{"id": r[0], "name": r[1], "municipality": r[2], "state": r[3], "brands": [b for b in r[4].split("|") if b]} for r in csv.reader(io.StringIO(out))]


def match_brand(brand, municipality, state, facilities):
    bt = tokens(brand)
    bm = set(muni(municipality))
    best = None
    for f in facilities:
        same_state = norm(f["state"]) == norm(state)
        if not same_state:
            continue
        same_muni = bool(bm & set(muni(f["municipality"])))
        for label in [f["name"]] + f["brands"]:
            ft = tokens(label)
            shared = set(bt) & set(ft)
            ratio = difflib.SequenceMatcher(None, " ".join(bt), " ".join(ft)).ratio()
            if shared and (ratio >= 0.8 or (same_muni and ratio >= 0.6)) and (same_muni or ratio >= 0.9):
                kind = "likely" if same_muni else "possible"
            elif same_muni and shared:
                kind = "possible"
            else:
                continue
            score = (kind == "likely", ratio)
            if best is None or score > best[0]:
                best = (score, kind, f, label)
    return best


def main():
    create = "--create-leads" in sys.argv
    incl_oax = "--include-oaxaca-singles" in sys.argv
    rows = [r for r in csv.DictReader(open(CSV_PATH, encoding="utf-8-sig")) if r.get("brand_model")]
    facilities = load_facilities()
    print(f"rows in file: {len(rows)}   listings in registry: {len(facilities)}")
    print("by kind:", dict(collections.Counter(r["brand_model"] for r in rows)))

    singles, bottlers = [], []
    for r in rows:
        (singles if r["brand_model"] == "single_palenque_brand" else bottlers).append(r)

    out_rows, queue = [], []
    print("\n== SINGLE-PALENQUE BRANDS ==")
    sm = {"likely": [], "possible": [], "none": []}
    for r in singles:
        m = match_brand(r["parent_brand"], r["municipality"], r["state"], facilities)
        kind = m[1] if m else "none"
        sm[kind].append((r, m))
        out_rows.append([r["state"], r["municipality"], r["brand_model"], r["parent_brand"], r["maestro_or_expression"], kind, m[2]["id"] if m else "", m[2]["name"] if m else ""])
    print(f"LIKELY already in registry: {len(sm['likely'])}")
    for r, m in sm["likely"]:
        print(f"  {r['parent_brand'][:30]:30} | {r['municipality'][:22]:22} <-> #{m[2]['id']} {m[2]['name'][:34]}")
    print(f"POSSIBLE (check): {len(sm['possible'])}")
    for r, m in sm["possible"]:
        print(f"  {r['parent_brand'][:30]:30} | {r['municipality'][:22]:22} <-> #{m[2]['id']} {m[2]['name'][:30]} [{m[2]['municipality'][:16]}]")
    new_s = sm["none"]
    by_state = collections.Counter(r["state"] for r, _ in new_s)
    print(f"NOT in registry: {len(new_s)}  by state: {dict(by_state)}")
    for r, _ in new_s:
        flag = "" if (r["state"] != "Oaxaca" or incl_oax) else "   (Oaxaca: report only)"
        print(f"  {r['state'][:12]:12} {r['municipality'][:24]:24} {r['parent_brand'][:34]}{flag}")
        if r["state"] != "Oaxaca" or incl_oax:
            queue.append(("single", r))

    print("\n== MULTI-VILLAGE BOTTLERS (grouped by the maestro behind them) ==")
    groups, skipped = collections.OrderedDict(), []
    for r in bottlers:
        p = person_of(r["maestro_or_expression"], r["municipality"], r["state"])
        if not p:
            skipped.append(r)
            continue
        groups.setdefault((norm(p), norm(r["municipality"]), r["state"]), {"person": p, "municipality": r["municipality"], "state": r["state"], "rows": []})["rows"].append(r)
    print(f"maestros found: {len(groups)}   rows with no person named (regional bottlings, expressions): {len(skipped)}")
    for g in groups.values():
        brands = sorted({x["parent_brand"] for x in g["rows"]})
        hit = None
        for b in brands:
            m = match_brand(b, g["municipality"], g["state"], facilities)
            if m and (hit is None or m[0] > hit[0]):
                hit = m
        # A multi-village brand's label sitting on some listing proves nothing about THIS maestro: only a same-municipality
        # match suppresses the lead; a looser one is shown as a hint but the lead is still queued.
        strong = bool(hit and hit[1] == "likely")
        tag = (f"~ #{hit[2]['id']} {hit[2]['name'][:26]}" + ("" if strong else " (weak, still queued)")) if hit else ""
        print(f"  {g['person'][:34]:34} | {g['municipality'][:22]:22} | {', '.join(brands)[:46]} {tag}")
        if not strong:
            queue.append(("maestro", g))
        out_rows.append([g["state"], g["municipality"], "maestro_group", ", ".join(brands), g["person"], "possible" if hit else "none", hit[2]["id"] if hit else "", hit[2]["name"] if hit else ""])
    print("skipped rows (no person):")
    for r in skipped:
        print(f"  {r['state'][:12]:12} {r['municipality'][:22]:22} {r['listing_label'][:56]}")

    with open(os.environ.get("BRANDS_OUT","/root/brands_match.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["state", "municipality", "kind", "brand", "maestro", "result", "listing_id", "listing_name"])
        w.writerows(out_rows)
    print(f"\nwould queue as leads: {len(queue)}   (full table: /root/brands_match.csv)")
    if not create:
        print("(read-only: nothing written. Re-run with --create-leads to queue them.)")
        return

    values = []
    for kind, x in queue:
        if kind == "single":
            r = x
            url, host = clean_url(r["url"])
            key = f"br-{slug(r['parent_brand'])}-{slug(r['municipality'])}-{slug(r['state'])}"[:120]
            title = f"New brand: {r['parent_brand']} ({r['municipality']}, {r['state']})"
            note = ("From the Gemini brand list (Dec 2026): a single-palenque brand not yet in the registry. "
                    + (f"Listed source is only a general page ({host}); find the brand's own site or Facebook. " if host and not url else "")
                    + "Check the registry search first, then create a listing from this lead.")
        else:
            g = x
            urls = [clean_url(r["url"]) for r in g["rows"]]
            url = next((u for u, _ in urls if u), None)
            brands = sorted({r["parent_brand"] for r in g["rows"]})
            key = f"mt-{slug(g['person'])}-{slug(g['municipality'])}-{slug(g['state'])}"[:120]
            title = f"Maestro {g['person']} ({g['municipality']}, {g['state']}): {', '.join(brands)}"[:200]
            note = ("From the Gemini brand list (Dec 2026): these brands are bottled from this maestro's palenque (multi-village bottlers buy from several palenques). "
                    "The palenque, not the bottle, is what the registry lists. Check the registry search first, then create a listing and note which brands it supplies. "
                    "Listed expressions: " + "; ".join(sorted({r['listing_label'] for r in g['rows']}))[:600])
        values.append(f"({sql_quote(key)}, {sql_quote(title)}, 'other', {sql_quote(url) if url else 'NULL'}, {sql_quote(note)}, 'claude')")
    if not values:
        print("nothing to queue")
        return
    sql = ("BEGIN;\nINSERT INTO research_leads (lead_key, title, lead_type, source_url, note, created_by) VALUES\n" + ",\n".join(values) +
           "\nON CONFLICT (lead_key) DO NOTHING;\nSELECT count(*) AS leads_now FROM research_leads;\nCOMMIT;\n")
    r = subprocess.run(["psql", os.environ["DATABASE_URL"], "-X", "-v", "ON_ERROR_STOP=1"], input=sql, capture_output=True, text=True)
    print(r.stdout[-400:], r.stderr[-400:])
    if r.returncode:
        sys.exit(1)


if __name__ == "__main__":
    main()
