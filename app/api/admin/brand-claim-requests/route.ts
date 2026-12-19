import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { mailConfigured, sendMail } from "@/lib/email"
import { siteUrl } from "@/lib/loginLinks"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const all = req.nextUrl.searchParams.get("status") === "all"
  const r = await getPool().query(
    `SELECT q.*, cb.brand_name, cb.brand_slug, cb.contact_email AS brand_contact_email, cb.contact_phone AS brand_contact_phone
       FROM brand_claim_requests q JOIN commercial_brands cb ON cb.id = q.brand_id
      WHERE ($1::boolean OR q.status = 'pending') ORDER BY (q.status='pending') DESC, q.created_at DESC LIMIT 200`, [all])
  return adminJson(r.rows)
}

// action: approve | reject (id, note?). Approve adds the email as a brand owner and emails them where to sign in.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null
  const c = await getPool().connect()
  let notify: { email: string; brand: string } | null = null
  try {
    await c.query("BEGIN")
    const q = (await c.query(`SELECT q.*, cb.brand_name FROM brand_claim_requests q JOIN commercial_brands cb ON cb.id=q.brand_id WHERE q.id=$1 AND q.status='pending' FOR UPDATE OF q`, [id])).rows[0]
    if (!q) { await c.query("ROLLBACK"); return adminJson({ error: "Not found or already reviewed" }, { status: 404 }) }
    if (b.action === "approve") {
      await c.query(`INSERT INTO brand_owners (brand_id, email) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [q.brand_id, q.email])
      await c.query(`UPDATE brand_claim_requests SET status='approved', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
      await c.query(`UPDATE brand_contacts SET stage='replied', last_contacted_at = coalesce(last_contacted_at, now()), updated_at=now() WHERE brand_id=$1 AND lower(email)=$2 AND stage IN ('new','invited')`, [q.brand_id, q.email])
      notify = { email: q.email, brand: q.brand_name }
    } else if (b.action === "reject") {
      await c.query(`UPDATE brand_claim_requests SET status='rejected', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
    } else { await c.query("ROLLBACK"); return adminJson({ error: "Unknown action" }, { status: 400 }) }
    await c.query("COMMIT")
  } catch (e) { await c.query("ROLLBACK").catch(() => {}); console.error("claim request review failed", e instanceof Error ? e.message : e); return adminJson({ error: "Could not save" }, { status: 500 }) } finally { c.release() }
  let emailed = false
  if (notify && mailConfigured()) {
    try {
      const u = `${siteUrl()}/mi-marca`
      await sendMail(notify.email, `Tu acceso a ${notify.brand} en 3deMayo`,
        `<p>Hola,</p><p>Aprobamos tu solicitud para administrar <b>${notify.brand.replace(/[<>&]/g, "")}</b> en 3deMayo.</p><p>Entra en <a href="${u}">${u}</a> con este mismo correo; te enviaremos un enlace de acceso, sin contraseña. Lo que envíes se revisa antes de publicarse.</p><p>3deMayo</p>`,
        `Aprobamos tu solicitud para administrar ${notify.brand} en 3deMayo.\n\nEntra en ${u} con este mismo correo; te enviaremos un enlace de acceso. Lo que envíes se revisa antes de publicarse.\n\n3deMayo`)
      emailed = true
    } catch (e) { console.error("approval email failed", e instanceof Error ? e.name : "error") }
  }
  return adminJson({ ok: true, emailed })
}
