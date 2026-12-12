import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"

// Admin-only: switch one listing between the full public profile and the basic one
// (no contact info, brands, ratings or story text). Takes effect on the next page load.
export async function PATCH(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.facility_id)
  if (!Number.isInteger(id) || id < 1) return adminJson({ error: "facility_id is required" }, { status: 400 })
  if (b?.profile_mode !== "basic" && b?.profile_mode !== "full") return adminJson({ error: "profile_mode must be basic or full" }, { status: 400 })
  try {
    const { rows } = await getPool().query(
      `UPDATE facilities
          SET profile_mode = $1,
              profile_limited_at = CASE WHEN $1 = 'basic' THEN now() ELSE NULL END
        WHERE id = $2
    RETURNING slug, profile_mode`,
      [b.profile_mode, id]
    )
    if (!rows[0]) return adminJson({ error: "Listing not found" }, { status: 404 })
    // Public pages cache the API response for an hour: clear it now so a privacy request shows up at once.
    const slug: string = rows[0].slug
    for (const p of [`/palenques/${slug}`, `/en/palenques/${slug}`, "/palenques", "/en/palenques", "/maestras", "/en/maestras", "/sitemap.xml"]) {
      try { revalidatePath(p) } catch { /* ignore */ }
    }
    for (const p of ["/agaves/[slug]", "/en/agaves/[slug]"]) {
      try { revalidatePath(p, "page") } catch { /* ignore */ }
    }
    return adminJson({ ok: true, profile_mode: rows[0].profile_mode })
  } catch (e) {
    console.error("facility-profile PATCH failed", e)
    return adminJson({ error: "Could not change the profile mode" }, { status: 500 })
  }
}
