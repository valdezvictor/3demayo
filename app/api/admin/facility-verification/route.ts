import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"

const LEVELS = ["none", "site", "producer", "certificate"]

// Admin-only: set how a listing was verified. The note (link, call date, document) stays private.
export async function PATCH(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.facility_id)
  if (!Number.isInteger(id) || id < 1) return adminJson({ error: "facility_id is required" }, { status: 400 })
  if (!LEVELS.includes(b?.level)) return adminJson({ error: "Invalid verification level" }, { status: 400 })
  const note = typeof b?.note === "string" ? b.note.trim().slice(0, 300) : ""
  try {
    const { rows } = await getPool().query(
      `UPDATE facilities
          SET verified_level = $1::text,
              verified_at = CASE WHEN $1::text = 'none' THEN NULL ELSE now() END,
              verified_note = CASE WHEN $1::text = 'none' THEN NULL ELSE NULLIF($3::text, '') END
        WHERE id = $2
    RETURNING slug, verified_level, verified_at, verified_note`,
      [b.level, id, note]
    )
    if (!rows[0]) return adminJson({ error: "Listing not found" }, { status: 404 })
    const slug: string = rows[0].slug
    for (const p of [`/palenques/${slug}`, `/en/palenques/${slug}`, "/palenques", "/en/palenques", "/maestras", "/en/maestras"]) {
      try { revalidatePath(p) } catch { /* ignore */ }
    }
    for (const p of ["/agaves/[slug]", "/en/agaves/[slug]"]) { try { revalidatePath(p, "page") } catch { /* ignore */ } }
    return adminJson({ ok: true, ...rows[0] })
  } catch (e) {
    console.error("facility-verification PATCH failed", e)
    return adminJson({ error: "Could not change the verification" }, { status: 500 })
  }
}
