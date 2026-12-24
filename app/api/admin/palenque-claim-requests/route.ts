import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { mailConfigured, sendMail } from "@/lib/email"
import { siteUrl } from "@/lib/loginLinks"

export const dynamic = "force-dynamic"
export async function GET() {
  const denied = requireAdmin(); if (denied) return denied
  const r = await getPool().query(
    `SELECT q.*, f.name AS facility_name, f.slug AS facility_slug, f.municipality, f.state FROM palenque_claim_requests q JOIN facilities f ON f.id = q.facility_id
      ORDER BY (q.status='pending') DESC, q.created_at DESC LIMIT 200`)
  return adminJson(r.rows)
}
// action: approve | reject. Approve makes that email an owner of the palenque and emails them where to sign in (/mi-palenque).
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (!Number.isInteger(id) || !["approve", "reject"].includes(b?.action)) return adminJson({ error: "id and action required" }, { status: 400 })
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null
  const c = await getPool().connect()
  let notify: { email: string; name: string } | null = null
  try {
    await c.query("BEGIN")
    const q = (await c.query(`SELECT q.*, f.name AS facility_name FROM palenque_claim_requests q JOIN facilities f ON f.id = q.facility_id WHERE q.id = $1 AND q.status = 'pending' FOR UPDATE OF q`, [id])).rows[0]
    if (!q) { await c.query("ROLLBACK"); return adminJson({ error: "Not found or already reviewed" }, { status: 404 }) }
    if (b.action === "approve") {
      await c.query(`INSERT INTO palenque_owners (facility_id, email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [q.facility_id, q.email])
      notify = { email: q.email, name: q.facility_name }
    }
    await c.query(`UPDATE palenque_claim_requests SET status = $2, admin_note = $3, reviewed_at = now() WHERE id = $1`, [id, b.action === "approve" ? "approved" : "rejected", note])
    await c.query("COMMIT")
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); console.error("palenque claim review failed", e instanceof Error ? e.message : e); return adminJson({ error: "Could not save" }, { status: 500 }) } finally { c.release() }
  let emailed = false
  if (notify && mailConfigured()) {
    try {
      const u = `${siteUrl()}/mi-palenque`, nm = notify.name.replace(/[<>&"]/g, "")
      await sendMail(notify.email, `Tu acceso a ${nm} en 3deMayo`,
        `<p>Hola,</p><p>Aprobamos tu solicitud para administrar <b>${nm}</b> en 3deMayo.</p><p>Entra en <a href="${u}">${u}</a> con este mismo correo; te enviaremos un enlace de acceso, sin contraseña. Lo que envíes se revisa antes de publicarse.</p><p>3deMayo</p>`,
        `Aprobamos tu solicitud para administrar ${nm} en 3deMayo.\n\nEntra en ${u} con este mismo correo; te enviaremos un enlace de acceso. Lo que envíes se revisa antes de publicarse.\n\n3deMayo`)
      emailed = true
    } catch (e) { console.error("palenque approval email failed", e instanceof Error ? e.name : "error") }
  }
  return adminJson({ ok: true, emailed })
}
