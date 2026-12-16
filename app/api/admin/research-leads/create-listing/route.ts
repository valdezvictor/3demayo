import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

export const dynamic = "force-dynamic"

const FACILITY_TYPES = ["palenque", "fabrica", "vinata"]

function clean(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null
  const t = v.trim().replace(/\s+/g, " ").slice(0, max)
  return t === "" ? null : t
}

function slugify(s: string): string {
  return s
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 80)
}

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

    // Duplicate guard: same name (accent/case-insensitive) in the same state, or same name anywhere in the same municipality
    if (b?.force !== true) {
      const dup = await client.query(
        `SELECT id, name, municipality, state, slug FROM facilities
          WHERE duplicate_of IS NULL
            AND translate(lower(name),'áéíóúüñ','aeiouun') = translate(lower($1),'áéíóúüñ','aeiouun')
            AND (state = $2 OR municipality = $3)
          LIMIT 5`,
        [name, state, municipality]
      )
      if (dup.rows.length) {
        await client.query("ROLLBACK")
        return adminJson({ error: "A listing with that name already exists", duplicates: dup.rows }, { status: 409 })
      }
    }

    const base = slugify(name) || "palenque"
    let slug = base
    for (let i = 2; i < 50; i++) {
      const hit = await client.query(`SELECT 1 FROM facilities WHERE slug = $1`, [slug])
      if (!hit.rows.length) break
      slug = `${base}-${i}`
    }

    const ins = await client.query(
      `INSERT INTO facilities (name, slug, state, municipality, country, facility_type, profile_mode, profile_limited_at, verified_level)
       VALUES ($1,$2,$3,$4,'México',$5,'basic',now(),'none')
       RETURNING id, slug, name`,
      [name, slug, state, municipality, type]
    )
    const f = ins.rows[0]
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
