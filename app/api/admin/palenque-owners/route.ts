import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"

export async function GET() {
  const denied = requireAdmin(); if (denied) return denied
  const r = await getPool().query(`SELECT o.id, o.email, o.added_at, o.last_login_at, f.name, f.slug, f.municipality, f.state FROM palenque_owners o JOIN facilities f ON f.id = o.facility_id ORDER BY lower(f.name), o.email`)
  return adminJson(r.rows)
}
// Add an owner by palenque slug + email.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const slug = typeof b?.slug === "string" ? b.slug.trim().toLowerCase().slice(0, 200) : ""
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : ""
  if (!slug || email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return adminJson({ error: "Palenque slug and a valid email required" }, { status: 400 })
  const f = (await getPool().query(`SELECT id FROM facilities WHERE slug = $1 AND duplicate_of IS NULL`, [slug])).rows[0]
  if (!f) return adminJson({ error: "No palenque with that slug" }, { status: 404 })
  await getPool().query(`INSERT INTO palenque_owners (facility_id, email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [f.id, email])
  return adminJson({ ok: true })
}
export async function DELETE(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const id = Number(req.nextUrl.searchParams.get("id")); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
  await getPool().query(`DELETE FROM palenque_owners WHERE id = $1`, [id])
  return adminJson({ ok: true })
}
