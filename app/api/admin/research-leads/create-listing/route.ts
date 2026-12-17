import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { FACILITY_TYPES, cleanName as clean, createBasicListing } from "@/lib/createListing"

export const dynamic = "force-dynamic"


// Admin-only: turn a research lead into a new listing and link the lead to it.
// New listings start as a BASIC profile (name, place, species only: no contact info,
// brands, ratings or story text) and "Not verified", so nothing is published that the
// producer has not published themselves. Duplicates are refused unless force=true.
export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }

  const leadId = Number(b?.lead_id)
  if (!Number.isInteger(leadId) || leadId < 1) return adminJson({ error: "lead_id is required" }, { status: 400 })
  const name = clean(b?.name, 120)
  const state = clean(b?.state, 60)
  const municipality = clean(b?.municipality, 100)
  const type = FACILITY_TYPES.includes(b?.facility_type) ? b.facility_type : "palenque"
  if (!name) return adminJson({ error: "Name is required" }, { status: 400 })
  if (!state) return adminJson({ error: "State is required" }, { status: 400 })
  if (!municipality) return adminJson({ error: "Municipality is required (use the place the producer names)" }, { status: 400 })

  const client = await getPool().connect()
  try {
    await client.query("BEGIN")
    const lead = await client.query(`SELECT id, facility_id, note FROM research_leads WHERE id = $1 FOR UPDATE`, [leadId])
    if (!lead.rows[0]) { await client.query("ROLLBACK"); return adminJson({ error: "Lead not found" }, { status: 404 }) }
    if (lead.rows[0].facility_id) { await client.query("ROLLBACK"); return adminJson({ error: "This lead is already linked to a listing" }, { status: 409 }) }

    const made = await createBasicListing(client, { name, state, municipality, type, force: b?.force === true })
    if (!made.ok) {
      await client.query("ROLLBACK")
      return adminJson({ error: "A listing with that name already exists", duplicates: made.duplicates }, { status: 409 })
    }
    const f = made.facility
    await client.query(
      `UPDATE research_leads SET facility_id = $1, status = CASE WHEN status = 'new' THEN 'checking' ELSE status END, updated_at = now() WHERE id = $2`,
      [f.id, leadId]
    )
    await client.query("COMMIT")
    for (const p of ["/palenques", "/en/palenques", "/sitemap.xml"]) { try { revalidatePath(p) } catch { /* ignore */ } }
    return adminJson({ ok: true, facility: f }, { status: 201 })
  } catch (e: any) {
    try { await client.query("ROLLBACK") } catch { /* ignore */ }
    console.error("create-listing failed", e)
    const detail = typeof e?.message === "string" ? e.message.slice(0, 200) : "unknown error"
    return adminJson({ error: `Could not create the listing: ${detail}` }, { status: 500 })
  } finally {
    client.release()
  }
}
