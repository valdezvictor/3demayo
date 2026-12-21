import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"
export async function GET() {
  const denied = requireAdmin(); if (denied) return denied
  const r = await getPool().query(
    `SELECT q.*, f.name AS facility_name, f.slug AS facility_slug, f.municipality, f.state FROM palenque_claim_requests q JOIN facilities f ON f.id = q.facility_id
      ORDER BY (q.status='pending') DESC, q.created_at DESC LIMIT 200`)
  return adminJson(r.rows)
}
// action: approve | reject. Approve = "this person looks like the real owner"; there is no palenque sign-in yet, so you follow up yourself.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (!Number.isInteger(id) || !["approve", "reject"].includes(b?.action)) return adminJson({ error: "id and action required" }, { status: 400 })
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null
  const r = await getPool().query(`UPDATE palenque_claim_requests SET status = $2, admin_note = $3, reviewed_at = now() WHERE id = $1 AND status = 'pending' RETURNING id`, [id, b.action === "approve" ? "approved" : "rejected", note])
  return r.rows[0] ? adminJson({ ok: true }) : adminJson({ error: "Not found or already reviewed" }, { status: 404 })
}
