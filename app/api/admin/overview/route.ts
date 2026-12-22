import { statfs } from "fs/promises"
import { getPool } from "@/app/lib/db"
import { UPLOAD_DIR } from "@/lib/mediaPaths"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"
const one = async <T,>(label: string, fn: () => Promise<T>): Promise<T | { error: string }> => { try { return await fn() } catch (e) { console.error("overview", label, e instanceof Error ? e.message : e); return { error: "unavailable" } } }

// Admin home: counts that tell you what needs attention, and whether the server is healthy. Counts only; no personal data.
export async function GET() {
  const denied = requireAdmin(); if (denied) return denied
  const pool = getPool()
  const t0 = Date.now()
  const n = async (sql: string) => (await pool.query(sql)).rows
  const [registry, leads, brands, contacts, members, waiting, db] = await Promise.all([
    one("registry", async () => (await n(`SELECT count(*)::int total, count(*) FILTER (WHERE profile_mode='full')::int full_profiles, count(*) FILTER (WHERE profile_mode='basic')::int basic_profiles, count(*) FILTER (WHERE verified_level <> 'none')::int verified FROM facilities WHERE duplicate_of IS NULL`))[0]),
    one("leads", async () => Object.fromEntries((await n(`SELECT status, count(*)::int n FROM research_leads GROUP BY status`)).map(r => [r.status, r.n]))),
    one("brands", async () => (await n(`SELECT count(*)::int total, count(*) FILTER (WHERE show_publicly)::int shown_without_palenque, (SELECT count(*)::int FROM brand_expressions) expressions, (SELECT count(*)::int FROM brand_owners) owners FROM commercial_brands`))[0]),
    one("contacts", async () => Object.fromEntries((await n(`SELECT stage, count(*)::int n FROM brand_contacts GROUP BY stage`)).map(r => [r.stage, r.n]))),
    one("members", async () => (await n(`SELECT count(*)::int total, count(*) FILTER (WHERE newsletter_opt_in)::int newsletter, count(*) FILTER (WHERE created_at > now() - interval '7 days')::int week, (SELECT count(*)::int FROM member_favorites) saved FROM members`))[0]),
    one("waiting", async () => (await n(`SELECT (SELECT count(*)::int FROM brand_edit_requests WHERE status='pending') brand_edits, (SELECT count(*)::int FROM brand_claim_requests WHERE status='pending') brand_claims, (SELECT count(*)::int FROM palenque_claim_requests WHERE status='pending') palenque_claims`))[0]),
    one("db", async () => (await n(`SELECT pg_size_pretty(pg_database_size(current_database())) size, (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) connections`))[0]),
  ])
  const dbMs = Date.now() - t0
  const disk = await one("disk", async () => { const s = await statfs("/"); const total = s.blocks * s.bsize, free = s.bavail * s.bsize; return { total_gb: +(total / 1e9).toFixed(1), free_gb: +(free / 1e9).toFixed(1), used_pct: Math.round((1 - free / total) * 100) } })
  const up = await one("uploads", async () => { const s = await statfs(UPLOAD_DIR); return { free_gb: +((s.bavail * s.bsize) / 1e9).toFixed(1) } })
  const m = process.memoryUsage()
  const env = (k: string) => !!process.env[k]
  return adminJson({
    registry, leads, brands, contacts, members, waiting,
    health: {
      checked_at: new Date().toISOString(), db, db_ms: dbMs, disk, uploads_disk: up,
      app: { uptime_hours: +(process.uptime() / 3600).toFixed(1), rss_mb: Math.round(m.rss / 1e6), node: process.version },
      // names only, never values
      config: { ADMIN_SESSION_SECRET: env("ADMIN_SESSION_SECRET"), ADMIN_EMAILS: env("ADMIN_EMAILS"), MAIL_FROM: env("MAIL_FROM"), SITE_URL: env("SITE_URL"), INVITE_POSTAL_ADDRESS: env("INVITE_POSTAL_ADDRESS"), GEMINI_API_KEY: env("GEMINI_API_KEY"), ANTHROPIC_API_KEY: env("ANTHROPIC_API_KEY") },
    },
  })
}
