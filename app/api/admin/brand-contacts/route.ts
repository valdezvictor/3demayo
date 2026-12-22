import { buildInvite, inviteBlocker, REPLY_TO } from "@/lib/invite"
import { sendMail } from "@/lib/email"
import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { STAGES, cleanRow, dedupeKey, normBrand } from "@/lib/brandContacts"

export const dynamic = "force-dynamic"
const MAX_ROWS = 1000
const COLS = `c.id, c.person_name, c.brand_name, c.brand_id, cb.brand_slug, c.email, c.phone, c.instagram_handle, c.facebook_url, c.website_url, c.location, c.source, c.stage, c.last_contacted_at, c.notes, c.created_at`

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const sp = req.nextUrl.searchParams
  const q = (sp.get("q") || "").trim().slice(0, 80), stage = sp.get("stage") || "", only = sp.get("only") || ""
  const where: string[] = [], params: unknown[] = []
  if (q) { params.push(`%${q.toLowerCase()}%`); where.push(`(lower(coalesce(c.person_name,'')) LIKE $1 OR lower(coalesce(c.brand_name,'')) LIKE $1 OR lower(coalesce(c.email,'')) LIKE $1 OR lower(coalesce(c.notes,'')) LIKE $1)`) }
  if ((STAGES as readonly string[]).includes(stage)) { params.push(stage); where.push(`c.stage = $${params.length}`) }
  if (only === "nobrand") where.push(`c.brand_id IS NULL`)
  if (only === "noemail") where.push(`c.email IS NULL`)
  const pool = getPool()
  const [rows, counts] = await Promise.all([
    pool.query(`SELECT ${COLS} FROM brand_contacts c LEFT JOIN commercial_brands cb ON cb.id = c.brand_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY c.updated_at DESC LIMIT 300`, params),
    pool.query(`SELECT stage, count(*)::int n FROM brand_contacts GROUP BY stage`),
  ])
  return adminJson({ items: rows.rows, counts: Object.fromEntries(counts.rows.map(r => [r.stage, r.n])) })
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const pool = getPool()
  const action = b?.action

  if (action === "import" || action === "preview") {
    const input: unknown[] = Array.isArray(b.rows) ? b.rows.slice(0, MAX_ROWS + 1) : []
    if (input.length > MAX_ROWS) return adminJson({ error: `At most ${MAX_ROWS} rows per import. Split the file.` }, { status: 400 })
    const brands = (await pool.query(`SELECT id, brand_name FROM commercial_brands`)).rows
    const byName = new Map<string, number>(); for (const r of brands) byName.set(normBrand(r.brand_name), r.id)
    const seen = new Set<string>(), valid: { key: string; row: ReturnType<typeof cleanRow>; brand_id: number | null }[] = []
    let skipped = 0, inFile = 0
    for (const raw of input) {
      const row = cleanRow((raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>)
      const key = dedupeKey(row)
      if (!key) { skipped++; continue }
      if (seen.has(key)) { inFile++; continue }
      seen.add(key)
      valid.push({ key, row, brand_id: row.brand_name ? byName.get(normBrand(row.brand_name)) ?? null : null })
    }
    const existing = new Set<string>((await pool.query(`SELECT dedupe_key FROM brand_contacts WHERE dedupe_key = ANY($1)`, [valid.map(v => v.key)])).rows.map(r => r.dedupe_key))
    const fresh = valid.filter(v => !existing.has(v.key))
    const summary = { rows: input.length, new: fresh.length, already_have: valid.length - fresh.length, duplicates_in_file: inFile, no_identifier: skipped, matched_to_brand: fresh.filter(v => v.brand_id).length, with_email: fresh.filter(v => v.row.email).length }
    if (action === "preview") return adminJson({ ok: true, summary, sample: fresh.slice(0, 8).map(v => ({ ...v.row, brand_matched: !!v.brand_id })) })
    const batch = `import_${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "")}`
    const source = typeof b.source === "string" && /^[a-z0-9_ -]{2,40}$/i.test(b.source) ? b.source : "own_network"
    let inserted = 0
    for (const v of fresh) {
      const r = v.row
      const res = await pool.query(
        `INSERT INTO brand_contacts (dedupe_key, person_name, brand_name, brand_id, email, phone, instagram_handle, facebook_url, website_url, location, source, stage, notes, import_batch)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (dedupe_key) DO NOTHING`,
        [v.key, r.person_name, r.brand_name, v.brand_id, r.email, r.phone, r.instagram_handle, r.facebook_url, r.website_url, r.location, source, r.stage || "new", r.notes, batch])
      inserted += res.rowCount || 0
    }
    return adminJson({ ok: true, summary, inserted, batch })
  }

  if (action === "update") {
    const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
    const sets: string[] = [], vals: unknown[] = []
    const add = (c: string, v: unknown) => { vals.push(v); sets.push(`${c} = $${vals.length}`) }
    if ("stage" in b) {
      if (!(STAGES as readonly string[]).includes(b.stage)) return adminJson({ error: "Invalid stage" }, { status: 400 })
      add("stage", b.stage)
      if (["invited", "replied"].includes(b.stage)) sets.push("last_contacted_at = now()")
    }
    if ("notes" in b) add("notes", typeof b.notes === "string" ? b.notes.slice(0, 1000) : null)
    if ("brand_id" in b) {
      if (b.brand_id === null) add("brand_id", null)
      else { const ok = await pool.query(`SELECT id FROM commercial_brands WHERE id = $1`, [Number(b.brand_id)]); if (!ok.rows[0]) return adminJson({ error: "Brand not found" }, { status: 404 }); add("brand_id", ok.rows[0].id) }
    }
    if (!sets.length) return adminJson({ error: "Nothing to update" }, { status: 400 })
    vals.push(id)
    const r = await pool.query(`UPDATE brand_contacts SET ${sets.join(", ")}, updated_at = now() WHERE id = $${vals.length} RETURNING id`, vals)
    return r.rows[0] ? adminJson({ ok: true }) : adminJson({ error: "Not found" }, { status: 404 })
  }

  if (action === "add" || action === "add_from_brand") { // one contact by hand, or copied from a brand's private contact fields
    let name = typeof b.person_name === "string" ? b.person_name.trim().slice(0, 120) : ""
    let email = typeof b.email === "string" ? b.email.trim().toLowerCase().slice(0, 254) : ""
    let phone = typeof b.phone === "string" ? b.phone.trim().slice(0, 40) : ""
    let brandId = Number(b.brand_id); let brandName = ""
    if (!Number.isInteger(brandId)) return adminJson({ error: "Pick a brand" }, { status: 400 })
    const br = (await pool.query(`SELECT brand_name, contact_email, contact_phone FROM commercial_brands WHERE id = $1`, [brandId])).rows[0]
    if (!br) return adminJson({ error: "Brand not found" }, { status: 404 })
    brandName = br.brand_name
    if (action === "add_from_brand") { email = (br.contact_email || "").toLowerCase(); phone = br.contact_phone || "" }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return adminJson({ error: action === "add_from_brand" ? "This brand has no contact email saved yet. Add it in Brands and save first." : "A valid email is required" }, { status: 400 })
    const r = await pool.query(
      `INSERT INTO brand_contacts (dedupe_key, person_name, brand_name, brand_id, email, phone, source, stage) VALUES ($1,$2,$3,$4,$5,$6,'manual','new')
       ON CONFLICT (dedupe_key) DO UPDATE SET brand_id = EXCLUDED.brand_id, brand_name = EXCLUDED.brand_name, updated_at = now() RETURNING id, (xmax = 0) AS created`,
      ["e:" + email, name || null, brandName, brandId, email, phone || null])
    return adminJson({ ok: true, id: r.rows[0].id, created: r.rows[0].created })
  }

  if (action === "invite_preview" || action === "invite_send") {
    const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
    const q = (await pool.query(
      `SELECT c.id, c.person_name, c.email, c.facebook_url, c.instagram_handle, c.stage, c.brand_id, c.last_contacted_at, cb.brand_name, cb.brand_slug,
              (cb.show_publicly OR EXISTS (SELECT 1 FROM palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id WHERE l.brand_id = cb.id AND l.link_level <> 'lead' AND f.profile_mode <> 'basic' AND f.duplicate_of IS NULL)) AS page_public
         FROM brand_contacts c LEFT JOIN commercial_brands cb ON cb.id = c.brand_id WHERE c.id = $1`, [id])).rows[0]
    if (!q) return adminJson({ error: "Contact not found" }, { status: 404 })
    const blocked = await inviteBlocker(pool, q)
    const msg = q.brand_slug ? buildInvite({ id: q.id, person_name: q.person_name, brand_name: q.brand_name, brand_slug: q.brand_slug, page_public: !!q.page_public, met: (["facebook", "instagram", "none"].includes(b.met) ? b.met : q.facebook_url ? "facebook" : q.instagram_handle ? "instagram" : "none") }) : null
    if (action === "invite_preview") return adminJson({ ok: true, blocked, to: q.email, subject: msg?.subject, text: msg?.text, met: b.met || (q.facebook_url ? "facebook" : q.instagram_handle ? "instagram" : "none") })
    if (blocked || !msg) return adminJson({ error: blocked || "Link this contact to a brand first" }, { status: 409 })
    // claim the slot first so a double click cannot send twice
    const claim = await pool.query(`UPDATE brand_contacts SET stage = 'invited', last_contacted_at = now(), updated_at = now() WHERE id = $1 AND (last_contacted_at IS NOT DISTINCT FROM $2::timestamptz) RETURNING id`, [id, q.last_contacted_at])
    if (!claim.rows[0]) return adminJson({ error: "This contact just changed. Reload and try again." }, { status: 409 })
    try { await sendMail(q.email, msg.subject, msg.html, msg.text, REPLY_TO) }
    catch (e) {
      await pool.query(`UPDATE brand_contacts SET stage = $2, last_contacted_at = $3, updated_at = now() WHERE id = $1`, [id, q.stage, q.last_contacted_at])
      console.error("invite send failed", e instanceof Error ? e.name : "error")
      return adminJson({ error: "The email could not be sent. Nothing was recorded." }, { status: 502 })
    }
    return adminJson({ ok: true })
  }

  if (action === "relink") { // match unlinked contacts to brands by name (after you add brands)
    const r = await pool.query(`UPDATE brand_contacts c SET brand_id = cb.id, updated_at = now()
      FROM commercial_brands cb WHERE c.brand_id IS NULL AND c.brand_name IS NOT NULL
        AND translate(lower(regexp_replace(c.brand_name,'[^[:alnum:]]+',' ','g')),'áéíóúüñ','aeiouun') = translate(lower(regexp_replace(cb.brand_name,'[^[:alnum:]]+',' ','g')),'áéíóúüñ','aeiouun')`)
    return adminJson({ ok: true, linked: r.rowCount })
  }

  if (action === "delete") {
    const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
    await pool.query(`DELETE FROM brand_contacts WHERE id = $1`, [id])
    return adminJson({ ok: true })
  }
  return adminJson({ error: "Unknown action" }, { status: 400 })
}
