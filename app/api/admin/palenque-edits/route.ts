import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"
const refresh = () => { for (const p of ["/palenques", "/en/palenques"]) { try { revalidatePath(p) } catch { /* */ } } for (const p of ["/palenques/[slug]", "/en/palenques/[slug]"]) { try { revalidatePath(p, "page") } catch { /* */ } } }

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const all = req.nextUrl.searchParams.get("status") === "all"
  const r = await getPool().query(
    `SELECT r.id, r.owner_email, r.payload, r.status, r.admin_note, r.created_at, f.name, f.slug, f.municipality, f.state, f.profile_mode,
            f.highlight_es AS cur_highlight_es, f.highlight_en AS cur_highlight_en, f.website AS cur_website, f.phone AS cur_phone, f.agave_species AS cur_agave_species
       FROM palenque_edit_requests r JOIN facilities f ON f.id = r.facility_id
      WHERE ($1::boolean OR r.status = 'pending') ORDER BY (r.status='pending') DESC, r.created_at DESC LIMIT 200`, [all])
  return adminJson(r.rows)
}

// action: approve | reject (id, note?). Approve writes the proposed values onto the palenque.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (!Number.isInteger(id) || !["approve", "reject"].includes(b?.action)) return adminJson({ error: "id and action required" }, { status: 400 })
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null
  const c = await getPool().connect()
  try {
    await c.query("BEGIN")
    const r = (await c.query(`SELECT * FROM palenque_edit_requests WHERE id=$1 AND status='pending' FOR UPDATE`, [id])).rows[0]
    if (!r) { await c.query("ROLLBACK"); return adminJson({ error: "Request not found or already reviewed" }, { status: 404 }) }
    if (b.action === "approve") {
      const p = r.payload
      await c.query(`UPDATE facilities SET highlight_es=$2, highlight_en=$3, website=$4, phone=$5, agave_species=$6, updated_at=now() WHERE id=$1`,
        [r.facility_id, p.highlight_es, p.highlight_en, p.website, p.phone, p.agave_species?.length ? p.agave_species : null])
      await c.query(`UPDATE palenque_edit_requests SET status='approved', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
    } else await c.query(`UPDATE palenque_edit_requests SET status='rejected', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
    await c.query("COMMIT")
    refresh()
    return adminJson({ ok: true })
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); console.error("palenque edit review failed", e instanceof Error ? e.message : e); return adminJson({ error: "Could not apply the change" }, { status: 500 }) } finally { c.release() }
}
