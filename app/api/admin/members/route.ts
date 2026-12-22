import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"
// Spreadsheet programs run a cell that starts with = + - @ as a formula; prefix those so an odd address can't.
const cell = (v: unknown) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const sp = req.nextUrl.searchParams
  const q = (sp.get("q") || "").trim().toLowerCase().slice(0, 80), only = sp.get("only") || ""
  const where: string[] = [], params: unknown[] = []
  if (q) { params.push(`%${q}%`); where.push(`m.email LIKE $${params.length}`) }
  if (only === "newsletter") where.push(`m.newsletter_opt_in`)
  if (only === "unverified") where.push(`m.email_verified_at IS NULL`)
  const pool = getPool()
  const csv = sp.get("format") === "csv"
  const rows = await pool.query(
    `SELECT m.id, m.email, m.newsletter_opt_in, m.email_verified_at, m.source, m.created_at, m.last_seen_at,
            (SELECT count(*)::int FROM member_favorites f WHERE f.member_id = m.id) AS saved
       FROM members m ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY m.created_at DESC LIMIT ${csv ? 20000 : 500}`, params)
  if (csv) {
    const head = "email,verified,newsletter,source,joined,last_seen,saved\n"
    const body = rows.rows.map(r => [r.email, r.email_verified_at ? "yes" : "no", r.newsletter_opt_in ? "yes" : "no", r.source, r.created_at?.toISOString?.().slice(0, 10), r.last_seen_at?.toISOString?.().slice(0, 10), r.saved].map(cell).join(",")).join("\n")
    return new Response(head + body + "\n", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="members-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } })
  }
  const c = (await pool.query(`SELECT count(*)::int total, count(*) FILTER (WHERE email_verified_at IS NOT NULL)::int verified, count(*) FILTER (WHERE newsletter_opt_in)::int newsletter, count(*) FILTER (WHERE created_at > now() - interval '7 days')::int week FROM members`)).rows[0]
  return adminJson({ counts: c, items: rows.rows })
}

// action: delete (id) — removes the member, their shelf, and turns off their newsletter.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (b?.action !== "delete" || !Number.isInteger(id)) return adminJson({ error: "action delete and id required" }, { status: 400 })
  const pool = getPool()
  const m = (await pool.query(`DELETE FROM members WHERE id = $1 RETURNING email`, [id])).rows[0]
  if (!m) return adminJson({ error: "Not found" }, { status: 404 })
  await pool.query(`UPDATE subscribers SET is_active = false WHERE lower(email) = $1`, [m.email])
  return adminJson({ ok: true })
}
