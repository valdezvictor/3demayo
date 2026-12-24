import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { mailConfigured, sendBulkMail } from "@/lib/email"
import { buildNewsletter, REPLY_TO } from "@/lib/newsletter"

export const dynamic = "force-dynamic"
const MAX_RECIPIENTS = 1000, BATCH = 20
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ELIGIBLE = `SELECT DISTINCT lower(s.email) AS email FROM subscribers s
   WHERE s.is_active = true AND s.email ~ '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'
     AND lower(s.email) NOT IN (SELECT email FROM email_suppressions)`
const postal = () => (process.env.INVITE_POSTAL_ADDRESS || "").trim()
const ready = () => mailConfigured() && postal().length > 5
const subj = (v: unknown) => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim().slice(0, 150) : "")
const bod = (v: unknown) => (typeof v === "string" ? v.slice(0, 20000) : "")

export async function GET() {
  const denied = requireAdmin(); if (denied) return denied
  const pool = getPool()
  const [act, el, src, sends] = await Promise.all([
    pool.query(`SELECT count(*)::int n FROM subscribers WHERE is_active = true`),
    pool.query(`SELECT count(*)::int n FROM (${ELIGIBLE}) t`),
    pool.query(`SELECT coalesce(source,'—') AS source, count(*)::int n FROM subscribers WHERE is_active = true GROUP BY 1 ORDER BY 2 DESC`),
    pool.query(`SELECT s.id, s.subject, s.status, s.recipients, s.created_at, s.finished_at,
                       count(*) FILTER (WHERE d.status='sent')::int sent, count(*) FILTER (WHERE d.status='failed')::int failed, count(*) FILTER (WHERE d.status='pending')::int pending
                  FROM newsletter_sends s LEFT JOIN newsletter_deliveries d ON d.send_id = s.id GROUP BY s.id ORDER BY s.id DESC LIMIT 20`),
  ])
  return adminJson({ active: act.rows[0].n, eligible: el.rows[0].n, by_source: src.rows, sends: sends.rows, ready: ready(), mail: mailConfigured(), postal: postal().length > 5, max: MAX_RECIPIENTS })
}

// action: preview | test | send | process | cancel
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const pool = getPool()

  if (b.action === "preview" || b.action === "test") {
    const subject = subj(b.subject), body = bod(b.body)
    if (!subject || !body.trim()) return adminJson({ error: "Write a subject and a message first." }, { status: 400 })
    const to = b.action === "test" ? (typeof b.to === "string" ? b.to.trim().toLowerCase() : "") : "preview@example.com"
    if (!EMAIL.test(to) || to.length > 254) return adminJson({ error: "Enter a valid email for the test." }, { status: 400 })
    const built = buildNewsletter(body, to, postal() || "(set INVITE_POSTAL_ADDRESS)", true)
    if (!built) return adminJson({ error: "ADMIN_SESSION_SECRET is not configured." }, { status: 503 })
    if (b.action === "preview") return adminJson({ html: built.html, text: built.text })
    if (!ready()) return adminJson({ error: "Mail is not configured: MAIL_FROM and INVITE_POSTAL_ADDRESS must be set on the server." }, { status: 503 })
    try {
      const mode = await sendBulkMail(to, `[PRUEBA] ${subject}`, built.html, built.text, built.oneClickUrl, REPLY_TO)
      return adminJson({ ok: true, headers: mode === "headers" })
    } catch (e) { console.error("newsletter test failed", e instanceof Error ? e.name : "error"); return adminJson({ error: "The test email could not be sent." }, { status: 502 }) }
  }

  if (b.action === "send") {
    const subject = subj(b.subject), body = bod(b.body)
    if (!subject || !body.trim()) return adminJson({ error: "Write a subject and a message first." }, { status: 400 })
    if (!ready()) return adminJson({ error: "Mail is not configured: MAIL_FROM and INVITE_POSTAL_ADDRESS must be set on the server." }, { status: 503 })
    if (!buildNewsletter(body, "a@b.co", postal())) return adminJson({ error: "ADMIN_SESSION_SECRET is not configured." }, { status: 503 })
    const c = await pool.connect()
    try {
      await c.query("BEGIN")
      await c.query(`LOCK TABLE newsletter_sends IN SHARE ROW EXCLUSIVE MODE`)
      if ((await c.query(`SELECT 1 FROM newsletter_sends WHERE status = 'sending' LIMIT 1`)).rows[0]) { await c.query("ROLLBACK"); return adminJson({ error: "Another send is still running. Finish or cancel it first." }, { status: 409 }) }
      const n = (await c.query(`SELECT count(*)::int n FROM (${ELIGIBLE}) t`)).rows[0].n
      if (n === 0) { await c.query("ROLLBACK"); return adminJson({ error: "There is nobody to send to." }, { status: 400 }) }
      if (n > MAX_RECIPIENTS) { await c.query("ROLLBACK"); return adminJson({ error: `That is ${n} people; the limit per send is ${MAX_RECIPIENTS}.` }, { status: 400 }) }
      const id = (await c.query(`INSERT INTO newsletter_sends (subject, body, recipients) VALUES ($1,$2,$3) RETURNING id`, [subject, body, n])).rows[0].id
      await c.query(`INSERT INTO newsletter_deliveries (send_id, email) SELECT $1, email FROM (${ELIGIBLE}) t`, [id])
      await c.query("COMMIT")
      return adminJson({ ok: true, id, recipients: n })
    } catch (e) { await c.query("ROLLBACK").catch(() => {}); console.error("newsletter start failed", e instanceof Error ? e.message : e); return adminJson({ error: "Could not start the send." }, { status: 500 }) } finally { c.release() }
  }

  if (b.action === "process" || b.action === "cancel") {
    const id = Number(b.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
    if (b.action === "cancel") {
      await pool.query(`UPDATE newsletter_sends SET status='cancelled', finished_at=now() WHERE id=$1 AND status='sending'`, [id])
      return adminJson({ ok: true })
    }
    const s = (await pool.query(`SELECT * FROM newsletter_sends WHERE id=$1`, [id])).rows[0]
    if (!s) return adminJson({ error: "Not found" }, { status: 404 })
    if (s.status !== "sending") return adminJson({ ok: true, done: true, status: s.status })
    if (!ready()) return adminJson({ error: "Mail is not configured." }, { status: 503 })
    // Claim a batch first (marked sent), then send; a failure flips the row to failed. Nobody is emailed twice, even if two tabs run this.
    const claimed = (await pool.query(
      `UPDATE newsletter_deliveries SET status='sent', sent_at=now()
        WHERE ctid IN (SELECT ctid FROM newsletter_deliveries WHERE send_id=$1 AND status='pending' ORDER BY email LIMIT ${BATCH} FOR UPDATE SKIP LOCKED)
          AND send_id=$1 RETURNING email`, [id])).rows as { email: string }[]
    let failed = 0
    for (const { email } of claimed) {
      try {
        const built = buildNewsletter(s.body, email, postal())!
        await sendBulkMail(email, s.subject, built.html, built.text, built.oneClickUrl, REPLY_TO)
      } catch (e) {
        failed++
        console.error("newsletter send failed", e instanceof Error ? e.name : "error")
        await pool.query(`UPDATE newsletter_deliveries SET status='failed', sent_at=NULL WHERE send_id=$1 AND email=$2`, [id, email])
      }
      await new Promise(r => setTimeout(r, 90))
    }
    const left = (await pool.query(`SELECT count(*)::int n FROM newsletter_deliveries WHERE send_id=$1 AND status='pending'`, [id])).rows[0].n
    if (left === 0) await pool.query(`UPDATE newsletter_sends SET status='done', finished_at=now() WHERE id=$1 AND status='sending'`, [id])
    return adminJson({ ok: true, done: left === 0, batch: claimed.length, failed, left })
  }
  return adminJson({ error: "Unknown action" }, { status: 400 })
}
