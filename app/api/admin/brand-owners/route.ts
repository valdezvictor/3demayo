import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const id = Number(req.nextUrl.searchParams.get("brand_id"))
  if (!Number.isInteger(id)) return adminJson({ error: "brand_id required" }, { status: 400 })
  const r = await getPool().query(`SELECT email, added_at, last_login_at FROM brand_owners WHERE brand_id=$1 ORDER BY email`, [id])
  return adminJson(r.rows)
}

// action: add | remove  (brand_id, email)
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.brand_id), email = typeof b?.email === "string" ? b.email.trim().toLowerCase().slice(0, 200) : ""
  if (!Number.isInteger(id) || !EMAIL.test(email)) return adminJson({ error: "A brand and a valid email are required" }, { status: 400 })
  const pool = getPool()
  if (b.action === "add") {
    const br = await pool.query(`SELECT 1 FROM commercial_brands WHERE id=$1`, [id]); if (!br.rows[0]) return adminJson({ error: "Brand not found" }, { status: 404 })
    await pool.query(`INSERT INTO brand_owners (brand_id, email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [id, email])
    return adminJson({ ok: true }, { status: 201 })
  }
  if (b.action === "remove") { await pool.query(`DELETE FROM brand_owners WHERE brand_id=$1 AND email=$2`, [id, email]); return adminJson({ ok: true }) }
  return adminJson({ error: "Unknown action" }, { status: 400 })
}
