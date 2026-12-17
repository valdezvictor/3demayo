import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { N, normQ } from "@/lib/brandsPublic"
import { FACILITY_TYPES, cleanName, createBasicListing } from "@/lib/createListing"

export const dynamic = "force-dynamic"

const TYPES = ["single_palenque", "multi_village_bottler", "house"]
const LEVELS = ["lead", "site", "producer", "certificate"]

function text(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null
  const t = v.trim().slice(0, max)
  return t === "" ? null : t
}
function url(v: unknown): string | null | undefined { // undefined = invalid, null = empty
  const t = text(v, 500)
  if (t === null) return null
  return /^https?:\/\/\S+$/i.test(t) ? t : undefined
}
function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60)
}
function refresh() {
  for (const p of ["/marcas", "/en/marcas", "/sitemap.xml"]) { try { revalidatePath(p) } catch { /* ignore */ } }
  for (const p of ["/marcas/[slug]", "/en/marcas/[slug]", "/palenques/[slug]", "/en/palenques/[slug]"]) { try { revalidatePath(p, "page") } catch { /* ignore */ } }
}

// Admin list: every brand (public or not) with its links. Contact fields are NOT returned here either; they are not edited on this screen.
export async function GET(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  const q = normQ((req.nextUrl.searchParams.get("q") || "").slice(0, 80))
  const only = req.nextUrl.searchParams.get("only") // "nolinks" | "hidden"
  const params: unknown[] = []
  const where: string[] = []
  if (q) { params.push(`%${q}%`); where.push(`(${N("cb.brand_name")} LIKE $1 OR cb.id IN (SELECT l.brand_id FROM palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id WHERE ${N("coalesce(l.maestro_name,'')")} LIKE $1 OR ${N("f.name")} LIKE $1 OR ${N("f.municipality")} LIKE $1))`) }
  if (only === "nolinks") where.push(`NOT EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = cb.id)`)
  if (only === "hidden") where.push(`NOT EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = cb.id AND l.link_level <> 'lead')`)
  try {
    const brands = await getPool().query(
      `SELECT cb.id, cb.brand_slug, cb.brand_name, cb.brand_type, cb.website_url, cb.facebook_url, cb.instagram_url, cb.is_women_led, cb.source_url, cb.note
         FROM commercial_brands cb ${where.length ? "WHERE " + where.join(" AND ") : ""}
        ORDER BY lower(cb.brand_name) LIMIT 400`, params)
    const ids = brands.rows.map(b => b.id)
    const links = ids.length ? await getPool().query(
      `SELECT l.brand_id, l.palenque_id, f.name AS facility_name, f.slug AS facility_slug, f.municipality, f.state, f.profile_mode,
              l.maestro_name, l.expressions, l.source_url, l.link_level, l.link_verified_at, l.link_note
         FROM palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id
        WHERE l.brand_id = ANY($1::int[]) ORDER BY f.name`, [ids]) : { rows: [] as any[] }
    const by = new Map<number, any[]>()
    for (const l of links.rows) { if (!by.has(l.brand_id)) by.set(l.brand_id, []); by.get(l.brand_id)!.push(l) }
    return adminJson(brands.rows.map(b => ({ ...b, links: by.get(b.id) || [] })))
  } catch (e) {
    console.error("admin brands GET failed", e)
    return adminJson({ error: "Could not load brands (has migration 010 been run?)" }, { status: 500 })
  }
}

// action: create | update | link | unlink | merge
export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const pool = getPool()
  try {
    if (b?.action === "create") {
      const name = text(b.brand_name, 120)
      if (!name) return adminJson({ error: "Brand name is required" }, { status: 400 })
      const type = TYPES.includes(b.brand_type) ? b.brand_type : null
      const u = url(b.website_url); if (u === undefined) return adminJson({ error: "Website must start with http:// or https://" }, { status: 400 })
      const dup = await pool.query(`SELECT id, brand_name FROM commercial_brands WHERE ${N("brand_name")} = ${N("$1::text")} LIMIT 1`, [name])
      if (dup.rows[0]) return adminJson({ error: `A brand called "${dup.rows[0].brand_name}" already exists (id ${dup.rows[0].id})`, existing_id: dup.rows[0].id }, { status: 409 })
      const base = slugify(name) || "marca"; let slug = base
      for (let i = 2; i < 50; i++) { if (!(await pool.query(`SELECT 1 FROM commercial_brands WHERE brand_slug = $1`, [slug])).rows.length) break; slug = `${base}-${i}` }
      const r = await pool.query(`INSERT INTO commercial_brands (brand_slug, brand_name, brand_type, website_url) VALUES ($1,$2,$3,$4) RETURNING id, brand_slug`, [slug, name, type, u])
      return adminJson({ ok: true, ...r.rows[0] }, { status: 201 })
    }

    if (b?.action === "new_listing") {
      const name = cleanName(b.name, 120), state = cleanName(b.state, 60), municipality = cleanName(b.municipality, 100)
      const type = FACILITY_TYPES.includes(b.facility_type) ? b.facility_type : "palenque"
      if (!name || !state || !municipality) return adminJson({ error: "Name, state and municipality are required (use the place the producer names)" }, { status: 400 })
      const c = await pool.connect()
      try {
        await c.query("BEGIN")
        const made = await createBasicListing(c, { name, state, municipality, type, force: b.force === true })
        if (!made.ok) { await c.query("ROLLBACK"); return adminJson({ error: "A listing with that name already exists", duplicates: made.duplicates }, { status: 409 }) }
        await c.query("COMMIT")
        for (const p of ["/palenques", "/en/palenques", "/sitemap.xml"]) { try { revalidatePath(p) } catch { /* ignore */ } }
        return adminJson({ ok: true, facility: made.facility }, { status: 201 })
      } catch (e) { try { await c.query("ROLLBACK") } catch { /* ignore */ } throw e } finally { c.release() }
    }

    if (b?.action === "update") {
      const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
      const sets: string[] = [], vals: unknown[] = []
      const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`) }
      if ("brand_name" in b) { const n = text(b.brand_name, 120); if (!n) return adminJson({ error: "Brand name cannot be empty" }, { status: 400 }); add("brand_name", n) }
      if ("brand_type" in b) { if (b.brand_type && !TYPES.includes(b.brand_type)) return adminJson({ error: "Bad type" }, { status: 400 }); add("brand_type", b.brand_type || null) }
      for (const k of ["website_url", "facebook_url", "instagram_url", "source_url"]) if (k in b) { const u = url(b[k]); if (u === undefined) return adminJson({ error: `${k} must start with http:// or https://` }, { status: 400 }); add(k, u) }
      if ("is_women_led" in b) add("is_women_led", b.is_women_led === true)
      if ("note" in b) add("note", text(b.note, 1000))
      if (!sets.length) return adminJson({ error: "Nothing to change" }, { status: 400 })
      vals.push(id)
      const r = await pool.query(`UPDATE commercial_brands SET ${sets.join(", ")}, updated_at = now() WHERE id = $${vals.length} RETURNING id`, vals)
      if (!r.rows[0]) return adminJson({ error: "Brand not found" }, { status: 404 })
      refresh(); return adminJson({ ok: true })
    }

    if (b?.action === "link") {
      const brandId = Number(b.brand_id), facId = Number(b.facility_id)
      if (!Number.isInteger(brandId) || !Number.isInteger(facId)) return adminJson({ error: "brand_id and facility_id required" }, { status: 400 })
      const level = LEVELS.includes(b.link_level) ? b.link_level : "lead"
      const src = url(b.source_url); if (src === undefined) return adminJson({ error: "Source must start with http:// or https://" }, { status: 400 })
      const exprs = Array.isArray(b.expressions) ? b.expressions.map((x: unknown) => text(x, 80)).filter(Boolean).slice(0, 20) : (typeof b.expressions === "string" ? b.expressions.split(/[;\n]/).map((x: string) => x.trim()).filter(Boolean).slice(0, 20) : [])
      await pool.query(
        `INSERT INTO palenque_brand_links (palenque_id, brand_id, relationship_type, maestro_name, expressions, source_url, link_level, link_verified_at, link_note)
         VALUES ($1,$2,(SELECT CASE WHEN count(*) > 0 THEN 'multi-palenque' ELSE 'exclusive' END FROM palenque_brand_links WHERE brand_id = $2 AND palenque_id <> $1),$3,$4,$5,$6, CASE WHEN $6 = 'lead' THEN NULL ELSE now() END, $7)
         ON CONFLICT (palenque_id, brand_id) DO UPDATE SET maestro_name = EXCLUDED.maestro_name, expressions = EXCLUDED.expressions, source_url = EXCLUDED.source_url,
           link_level = EXCLUDED.link_level, link_verified_at = CASE WHEN EXCLUDED.link_level = 'lead' THEN NULL WHEN palenque_brand_links.link_level IS DISTINCT FROM EXCLUDED.link_level THEN now() ELSE palenque_brand_links.link_verified_at END,
           link_note = EXCLUDED.link_note`,
        [facId, brandId, text(b.maestro_name, 120), exprs.length ? exprs : null, src, level, text(b.link_note, 300)])
      // keep the brand type honest: more than one palenque means it is a bottler, unless it was set to house
      await pool.query(`UPDATE commercial_brands SET brand_type = CASE WHEN (SELECT count(*) FROM palenque_brand_links WHERE brand_id = $1) > 1 AND coalesce(brand_type,'') <> 'house' THEN 'multi_village_bottler' WHEN brand_type IS NULL THEN 'single_palenque' ELSE brand_type END, updated_at = now() WHERE id = $1`, [brandId])
      refresh(); return adminJson({ ok: true })
    }

    if (b?.action === "unlink") {
      const r = await pool.query(`DELETE FROM palenque_brand_links WHERE brand_id = $1 AND palenque_id = $2`, [Number(b.brand_id), Number(b.facility_id)])
      refresh(); return adminJson({ ok: true, removed: r.rowCount })
    }

    if (b?.action === "merge") {
      const from = Number(b.from_id), into = Number(b.into_id)
      if (!Number.isInteger(from) || !Number.isInteger(into) || from === into) return adminJson({ error: "Pick two different brands" }, { status: 400 })
      const c = await pool.connect()
      try {
        await c.query("BEGIN")
        const moved = await c.query(`INSERT INTO palenque_brand_links (palenque_id, brand_id, relationship_type, maestro_name, expressions, source_url, link_level, link_verified_at, link_note)
            SELECT palenque_id, $2, relationship_type, maestro_name, expressions, source_url, link_level, link_verified_at, link_note FROM palenque_brand_links WHERE brand_id = $1
            ON CONFLICT (palenque_id, brand_id) DO NOTHING`, [from, into])
        await c.query(`DELETE FROM commercial_brands WHERE id = $1`, [from]) // links of the retired brand go with it (ON DELETE CASCADE)
        await c.query(`UPDATE commercial_brands SET brand_type = CASE WHEN (SELECT count(*) FROM palenque_brand_links WHERE brand_id = $1) > 1 AND coalesce(brand_type,'') <> 'house' THEN 'multi_village_bottler' ELSE brand_type END, updated_at = now() WHERE id = $1`, [into])
        await c.query("COMMIT")
        refresh(); return adminJson({ ok: true, moved: moved.rowCount })
      } catch (e) { await c.query("ROLLBACK"); throw e } finally { c.release() }
    }
    return adminJson({ error: "Unknown action" }, { status: 400 })
  } catch (e: any) {
    console.error("admin brands POST failed", e)
    const msg = e?.code === "23503" ? "That listing or brand does not exist" : "Could not save"
    return adminJson({ error: msg }, { status: 400 })
  }
}
