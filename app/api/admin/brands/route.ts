import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { N, normQ } from "@/lib/brandsPublic"
import { FACILITY_TYPES, cleanName, createBasicListing } from "@/lib/createListing"
import { promises as fs } from "fs"
import { filePath } from "@/lib/mediaPaths"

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
      `SELECT cb.id, cb.brand_slug, cb.brand_name, cb.brand_type, cb.website_url, cb.facebook_url, cb.instagram_url, cb.is_women_led, cb.source_url, cb.note, cb.show_publicly, cb.contact_email, cb.contact_phone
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
    const exs = ids.length ? await getPool().query(
      `SELECT id, brand_id, name, species, age_min, age_max, abv::float AS abv, palenque_id, source_url, sort_order, is_public,
              image_file, image_alt, image_permission_by, to_char(image_permission_on,'YYYY-MM-DD') AS image_permission_on, image_permission_note
         FROM brand_expressions WHERE brand_id = ANY($1::int[]) ORDER BY sort_order, lower(name)`, [ids]) : { rows: [] as any[] }
    const ex = new Map<number, any[]>()
    for (const e of exs.rows) { if (!ex.has(e.brand_id)) ex.set(e.brand_id, []); ex.get(e.brand_id)!.push(e) }
    return adminJson(brands.rows.map(b => ({ ...b, links: by.get(b.id) || [], expressions: ex.get(b.id) || [] })))
  } catch (e) {
    console.error("admin brands GET failed", e)
    return adminJson({ error: "Could not load brands (has migration 010 been run?)" }, { status: 500 })
  }
}

// action: create | update | link | unlink | merge | new_listing | expr_save | expr_delete | expr_image_remove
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

    if (b?.action === "expr_save") {
      const brandId = Number(b.brand_id)
      const name = text(b.name, 120)
      if (!Number.isInteger(brandId) || !name) return adminJson({ error: "Brand and expression name are required" }, { status: 400 })
      const num = (v: unknown) => (v === "" || v == null ? null : Number(v))
      const ageMin = num(b.age_min), ageMax = num(b.age_max), abv = num(b.abv)
      for (const [k, v] of [["age_min", ageMin], ["age_max", ageMax], ["abv", abv]] as const) if (v !== null && !Number.isFinite(v)) return adminJson({ error: `${k} must be a number` }, { status: 400 })
      const src = url(b.source_url); if (src === undefined) return adminJson({ error: "Source must start with http:// or https://" }, { status: 400 })
      const sp: string[] = (typeof b.species === "string" ? b.species.split(/[;,]/) : Array.isArray(b.species) ? b.species : [])
        .map((x: unknown) => String(x).trim().replace(/^agave\s+/i, "").toLowerCase()).filter(Boolean).filter((x: string, i: number, a: string[]) => a.indexOf(x) === i).slice(0, 8)
      const pal = b.palenque_id ? Number(b.palenque_id) : null
      const vals = [brandId, name, sp.length ? sp : null, ageMin, ageMax, abv, pal, src, Number(b.sort_order) || 0, b.is_public !== false]
      try {
        if (Number.isInteger(Number(b.id)) && Number(b.id) > 0) {
          const r = await pool.query(`UPDATE brand_expressions SET name=$2, species=$3, age_min=$4, age_max=$5, abv=$6, palenque_id=$7, source_url=$8, sort_order=$9, is_public=$10, updated_at=now() WHERE id=$11 AND brand_id=$1 RETURNING id`, [...vals, Number(b.id)])
          if (!r.rows[0]) return adminJson({ error: "Expression not found" }, { status: 404 })
          refresh(); return adminJson({ ok: true, id: r.rows[0].id })
        }
        const r = await pool.query(`INSERT INTO brand_expressions (brand_id, name, species, age_min, age_max, abv, palenque_id, source_url, sort_order, is_public) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, vals)
        refresh(); return adminJson({ ok: true, id: r.rows[0].id }, { status: 201 })
      } catch (e: any) {
        if (e?.code === "23505") return adminJson({ error: "This brand already has an expression with that name" }, { status: 409 })
        if (e?.code === "23514") return adminJson({ error: "Check the numbers: age 0–60 with min not above max, ABV 20–70" }, { status: 400 })
        throw e
      }
    }
    if (b?.action === "expr_delete" || b?.action === "expr_image_remove") {
      const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
      const cur = await pool.query(`SELECT image_file FROM brand_expressions WHERE id = $1`, [id])
      if (!cur.rows[0]) return adminJson({ error: "Expression not found" }, { status: 404 })
      if (b.action === "expr_delete") await pool.query(`DELETE FROM brand_expressions WHERE id = $1`, [id])
      else await pool.query(`UPDATE brand_expressions SET image_file=NULL, image_alt=NULL, image_permission_by=NULL, image_permission_on=NULL, image_permission_note=NULL, updated_at=now() WHERE id=$1`, [id])
      if (cur.rows[0].image_file) { try { await fs.unlink(filePath(cur.rows[0].image_file)) } catch { /* ignore */ } }
      refresh(); return adminJson({ ok: true })
    }

    if (b?.action === "update") {
      const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
      const sets: string[] = [], vals: unknown[] = []
      const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`) }
      if ("brand_name" in b) { const n = text(b.brand_name, 120); if (!n) return adminJson({ error: "Brand name cannot be empty" }, { status: 400 }); add("brand_name", n) }
      if ("brand_slug" in b) {
        const sl = typeof b.brand_slug === "string" ? b.brand_slug.trim().toLowerCase() : ""
        if (!/^[a-z0-9][a-z0-9-]{0,58}$/.test(sl)) return adminJson({ error: "URL name: lowercase letters, numbers and hyphens only (for example mezcal-codigo-70470)" }, { status: 400 })
        add("brand_slug", sl)
      }
      if ("brand_type" in b) { if (b.brand_type && !TYPES.includes(b.brand_type)) return adminJson({ error: "Bad type" }, { status: 400 }); add("brand_type", b.brand_type || null) }
      for (const k of ["website_url", "facebook_url", "instagram_url", "source_url"]) if (k in b) { const u = url(b[k]); if (u === undefined) return adminJson({ error: `${k} must start with http:// or https://` }, { status: 400 }); add(k, u) }
      if ("show_publicly" in b) add("show_publicly", b.show_publicly === true)
      if ("is_women_led" in b) add("is_women_led", b.is_women_led === true)
      if ("note" in b) add("note", text(b.note, 1000))
      if ("contact_email" in b) { const e = text(b.contact_email, 254)?.toLowerCase() ?? null; if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return adminJson({ error: "Contact email is not valid" }, { status: 400 }); add("contact_email", e) }
      if ("contact_phone" in b) add("contact_phone", text(b.contact_phone, 40))
      if (!sets.length) return adminJson({ error: "Nothing to change" }, { status: 400 })
      vals.push(id)
      let r
      try { r = await pool.query(`UPDATE commercial_brands SET ${sets.join(", ")}, updated_at = now() WHERE id = $${vals.length} RETURNING id`, vals) }
      catch (e: any) { if (e?.code === "23505") return adminJson({ error: "Another brand already uses that URL name" }, { status: 409 }); throw e }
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
        await c.query(`UPDATE brand_expressions SET brand_id = $2 WHERE brand_id = $1 AND lower(name) NOT IN (SELECT lower(name) FROM brand_expressions WHERE brand_id = $2)`, [from, into])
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
