import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { OWNER_COOKIE, currentOwnerEmail } from "@/lib/owner"

export const dynamic = "force-dynamic"
const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "Cache-Control": "no-store" } })
const text = (v: unknown, max: number) => { if (typeof v !== "string") return null; const t = v.trim().slice(0, max); return t === "" ? null : t }
const url = (v: unknown): string | null | undefined => { const t = text(v, 500); if (t === null) return null; return /^https?:\/\/\S+$/i.test(t) ? t : undefined }
const MAX_PENDING = 30

// What this owner may see: their brands, those brands' expressions, and the requests they have sent.
export async function GET() {
  const email = currentOwnerEmail(); if (!email) return json({ error: "Sign in" }, 401)
  const pool = getPool()
  const brands = await pool.query(
    `SELECT cb.id, cb.brand_slug, cb.brand_name, cb.description_es, cb.description_en, cb.website_url, cb.facebook_url, cb.instagram_url,
            (cb.show_publicly OR EXISTS (SELECT 1 FROM palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id WHERE l.brand_id = cb.id AND l.link_level <> 'lead' AND f.profile_mode <> 'basic' AND f.duplicate_of IS NULL)) AS is_public
       FROM brand_owners o JOIN commercial_brands cb ON cb.id = o.brand_id WHERE o.email = $1 ORDER BY lower(cb.brand_name)`, [email])
  if (!brands.rows.length) return json({ email, brands: [], has_palenques: (await pool.query(`SELECT 1 FROM palenque_owners WHERE email = $1 LIMIT 1`, [email])).rows.length > 0 })
  const ids = brands.rows.map(b => b.id)
  const ex = await pool.query(`SELECT id, brand_id, name, species, age_min, age_max, abv::float AS abv, is_public, (image_file IS NOT NULL) AS has_image FROM brand_expressions WHERE brand_id = ANY($1::int[]) ORDER BY sort_order, lower(name)`, [ids])
  const rq = await pool.query(`SELECT id, brand_id, kind, payload, status, admin_note, created_at FROM brand_edit_requests WHERE brand_id = ANY($1::int[]) AND owner_email = $2 ORDER BY created_at DESC LIMIT 100`, [ids, email])
  // never send the stored image file name back
  const requests = rq.rows.map(r => ({ ...r, payload: r.kind === "image" ? { expression_id: r.payload.expression_id, alt: r.payload.alt } : r.payload }))
  return json({ email, brands: brands.rows.map(b => ({ ...b, expressions: ex.rows.filter(e => e.brand_id === b.id) })), requests })
}

export async function POST(req: NextRequest) {
  const email = currentOwnerEmail(); if (!email) return json({ error: "Sign in" }, 401)
  let b: any; try { b = await req.json() } catch { return json({ error: "Invalid JSON" }, 400) }
  const pool = getPool()
  const brandId = Number(b?.brand_id)
  if (!Number.isInteger(brandId)) return json({ error: "brand_id required" }, 400)
  const own = await pool.query(`SELECT 1 FROM brand_owners WHERE brand_id = $1 AND email = $2`, [brandId, email])
  if (!own.rows[0]) return json({ error: "Not your brand" }, 403)
  const pending = await pool.query(`SELECT count(*)::int n FROM brand_edit_requests WHERE owner_email = $1 AND status = 'pending'`, [email])

  if (b.action === "withdraw") {
    const r = await pool.query(`UPDATE brand_edit_requests SET status='withdrawn', reviewed_at=now() WHERE id=$1 AND brand_id=$2 AND owner_email=$3 AND status='pending' RETURNING id`, [Number(b.request_id), brandId, email])
    return r.rows[0] ? json({ ok: true }) : json({ error: "Not found" }, 404)
  }
  if (pending.rows[0].n >= MAX_PENDING) return json({ error: "You have many changes waiting for review. Wait for them to be reviewed first." }, 429)

  if (b.action === "brand_edit") {
    const w = url(b.website_url), f = url(b.facebook_url), i = url(b.instagram_url)
    if (w === undefined || f === undefined || i === undefined) return json({ error: "Links must start with https://" }, 400)
    const payload = { description_es: text(b.description_es, 1500), description_en: text(b.description_en, 1500), website_url: w, facebook_url: f, instagram_url: i, palenque_name: text(b.palenque_name, 150) }
    await pool.query(`UPDATE brand_edit_requests SET status='withdrawn', reviewed_at=now() WHERE brand_id=$1 AND owner_email=$2 AND kind='brand' AND status='pending'`, [brandId, email])
    const r = await pool.query(`INSERT INTO brand_edit_requests (brand_id, owner_email, kind, payload) VALUES ($1,$2,'brand',$3) RETURNING id`, [brandId, email, JSON.stringify(payload)])
    return json({ ok: true, id: r.rows[0].id })
  }

  if (b.action === "expression_edit") {
    const name = text(b.name, 120); if (!name) return json({ error: "Name the expression" }, 400)
    const num = (v: unknown) => (v === "" || v == null ? null : Number(v))
    const a = num(b.age_min), z = num(b.age_max), abv = num(b.abv)
    for (const [k, v] of [["age_min", a], ["age_max", z], ["abv", abv]] as const) if (v !== null && !Number.isFinite(v)) return json({ error: `${k} must be a number` }, 400)
    if ((a !== null && (a < 0 || a > 60)) || (z !== null && (z < 0 || z > 60)) || (a !== null && z !== null && a > z)) return json({ error: "Age must be between 0 and 60 years, minimum first" }, 400)
    if (abv !== null && (abv < 20 || abv > 70)) return json({ error: "ABV must be between 20 and 70" }, 400)
    let exprId: number | null = null
    if (b.expression_id != null) {
      exprId = Number(b.expression_id)
      const e = await pool.query(`SELECT 1 FROM brand_expressions WHERE id=$1 AND brand_id=$2`, [exprId, brandId]); if (!e.rows[0]) return json({ error: "Expression not found" }, 404)
    }
    const species = (typeof b.species === "string" ? b.species.split(/[;,]/) : []).map((x: string) => x.trim().replace(/^agave\s+/i, "").toLowerCase()).filter(Boolean).slice(0, 8)
    const payload = { expression_id: exprId, name, species, age_min: a, age_max: z, abv, remove: b.remove === true }
    const r = await pool.query(`INSERT INTO brand_edit_requests (brand_id, owner_email, kind, payload) VALUES ($1,$2,'expression',$3) RETURNING id`, [brandId, email, JSON.stringify(payload)])
    return json({ ok: true, id: r.rows[0].id })
  }
  return json({ error: "Unknown action" }, 400)
}

export async function DELETE() { // sign out
  const res = NextResponse.json({ ok: true })
  res.cookies.set(OWNER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 })
  res.cookies.set("dm_in", "", { path: "/", maxAge: 0 })
  return res
}
