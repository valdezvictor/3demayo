import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { currentOwnerEmail } from "@/lib/owner"

export const dynamic = "force-dynamic"
const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "Cache-Control": "no-store" } })
const text = (v: unknown, max: number) => { if (typeof v !== "string") return null; const t = v.trim().slice(0, max); return t === "" ? null : t }
const url = (v: unknown): string | null | undefined => { const t = text(v, 500); if (t === null) return null; return /^https?:\/\/\S+$/i.test(t) ? t : undefined }
const MAX_PENDING = 20

// What this owner may see: their palenques (current public values) and the changes they have sent.
export async function GET() {
  const email = currentOwnerEmail(); if (!email) return json({ error: "Sign in" }, 401)
  const pool = getPool()
  const pal = await pool.query(
    `SELECT f.id, f.slug, f.name, f.municipality, f.state, f.highlight_es, f.highlight_en, f.website, f.phone, f.agave_species, f.profile_mode
       FROM palenque_owners o JOIN facilities f ON f.id = o.facility_id WHERE o.email = $1 AND f.duplicate_of IS NULL ORDER BY lower(f.name)`, [email])
  const hasBrands = (await pool.query(`SELECT 1 FROM brand_owners WHERE email = $1 LIMIT 1`, [email])).rows.length > 0
  if (!pal.rows.length) return json({ email, palenques: [], requests: [], has_brands: hasBrands })
  const rq = await pool.query(`SELECT id, facility_id, payload, status, admin_note, created_at FROM palenque_edit_requests WHERE facility_id = ANY($1::int[]) AND owner_email = $2 ORDER BY created_at DESC LIMIT 100`, [pal.rows.map(p => p.id), email])
  return json({ email, palenques: pal.rows, requests: rq.rows, has_brands: hasBrands })
}

export async function POST(req: NextRequest) {
  const email = currentOwnerEmail(); if (!email) return json({ error: "Sign in" }, 401)
  let b: any; try { b = await req.json() } catch { return json({ error: "Invalid JSON" }, 400) }
  const pool = getPool()
  const facilityId = Number(b?.facility_id)
  if (!Number.isInteger(facilityId)) return json({ error: "facility_id required" }, 400)
  const own = await pool.query(`SELECT 1 FROM palenque_owners WHERE facility_id = $1 AND email = $2`, [facilityId, email])
  if (!own.rows[0]) return json({ error: "Not your palenque" }, 403)

  if (b.action === "withdraw") {
    const r = await pool.query(`UPDATE palenque_edit_requests SET status='withdrawn', reviewed_at=now() WHERE id=$1 AND facility_id=$2 AND owner_email=$3 AND status='pending' RETURNING id`, [Number(b.request_id), facilityId, email])
    return r.rows[0] ? json({ ok: true }) : json({ error: "Not found" }, 404)
  }
  if (b.action !== "edit") return json({ error: "Unknown action" }, 400)
  const pending = await pool.query(`SELECT count(*)::int n FROM palenque_edit_requests WHERE owner_email = $1 AND status = 'pending'`, [email])
  if (pending.rows[0].n >= MAX_PENDING) return json({ error: "You have many changes waiting for review. Wait for them to be reviewed first." }, 429)

  const w = url(b.website); if (w === undefined) return json({ error: "The website must start with https://" }, 400)
  const phone = text(b.phone, 30); if (phone !== null && !/^[0-9+()\-.\s]{6,30}$/.test(phone)) return json({ error: "Phone: digits, spaces, + ( ) - only" }, 400)
  const species = (typeof b.agave_species === "string" ? b.agave_species.split(/[;,]/) : []).map((x: string) => x.trim().replace(/^agave\s+/i, "").toLowerCase().slice(0, 40)).filter(Boolean).slice(0, 8)
  const payload = { highlight_es: text(b.highlight_es, 1200), highlight_en: text(b.highlight_en, 1200), website: w, phone, agave_species: species }
  await pool.query(`UPDATE palenque_edit_requests SET status='withdrawn', reviewed_at=now() WHERE facility_id=$1 AND owner_email=$2 AND status='pending'`, [facilityId, email])
  const r = await pool.query(`INSERT INTO palenque_edit_requests (facility_id, owner_email, payload) VALUES ($1,$2,$3) RETURNING id`, [facilityId, email, JSON.stringify(payload)])
  return json({ ok: true, id: r.rows[0].id })
}
