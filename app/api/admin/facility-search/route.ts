import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

// Admin-only lookup used by the Contacts and Research Leads forms to pick a listing.
export async function GET(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 80)
  if (q.length < 2) return adminJson([])
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`
  try {
    const { rows } = await getPool().query(
      `SELECT id, slug, name, municipality, state
         FROM facilities
        WHERE duplicate_of IS NULL AND (name ILIKE $1 OR municipality ILIKE $1)
        ORDER BY name
        LIMIT 15`,
      [like]
    )
    return adminJson(rows)
  } catch (e) {
    console.error("facility-search failed", e)
    return adminJson({ error: "Search failed" }, { status: 500 })
  }
}
