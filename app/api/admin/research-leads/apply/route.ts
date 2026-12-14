import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { ARRAY_FIELDS, isMethodField, methodSupported, VOCAB } from "@/lib/enrich/methods"

export const dynamic = "force-dynamic"

// "Agave Inaequidens" and "inaequidens" are one species: drop a leading "Agave " and lowercase it, like the registry's own names.
const normSpecies = (v: string) => (/^\s*agave\s+/i.test(v) ? v.replace(/^\s*agave\s+/i, "").trim().toLowerCase() : v.trim())

// Admin-only: copy ONE verified production-method finding from a research lead onto its linked listing.
// The value is looked up in the lead's stored findings on the server, never trusted from the browser.
export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const leadId = Number(b?.lead_id)
  const field = String(b?.field || "")
  const value = String(b?.value || "")
  if (!Number.isInteger(leadId) || leadId < 1) return adminJson({ error: "lead_id is required" }, { status: 400 })
  if (!isMethodField(field)) return adminJson({ error: "That field cannot be applied from here" }, { status: 400 })

  const pool = getPool()
  const { rows } = await pool.query(
    `SELECT l.facility_id, l.enrichment, l.result_note, f.slug, f.name
       FROM research_leads l LEFT JOIN facilities f ON f.id = l.facility_id WHERE l.id = $1`, [leadId])
  const lead = rows[0]
  if (!lead) return adminJson({ error: "Lead not found" }, { status: 404 })
  if (!lead.facility_id) return adminJson({ error: "Link this lead to a listing first (Edit lead)" }, { status: 400 })

  const findings: any[] = [...(lead.enrichment?.anthropic?.findings || []), ...(lead.enrichment?.gemini?.findings || [])]
  const f = findings.find(x => x?.field === field && x?.value === value && x?.verified === true)
  if (!f) return adminJson({ error: "No verified finding like that on this lead" }, { status: 400 })
  if (field !== "agave_species" && !VOCAB[field].includes(value)) return adminJson({ error: "That value is not in the registry vocabulary, so it cannot be applied" }, { status: 400 })
  if (methodSupported(field, value, String(f.quote || "")) === false) return adminJson({ error: "The quote does not support that value" }, { status: 400 })

  const isArr = ARRAY_FIELDS.includes(field)
  const stored = field === "agave_species" ? normSpecies(value) : value
  const cur = await pool.query(`SELECT ${field} AS v FROM facilities WHERE id = $1`, [lead.facility_id])
  const before = cur.rows[0]?.v ?? null
  let changed = true
  if (isArr) {
    if (Array.isArray(before) && before.map((x: string) => normSpecies(x).toLowerCase()).includes(stored.toLowerCase())) changed = false
  } else if (before === value) changed = false
  else if (before !== null && before !== "" && !b?.overwrite) {
    return adminJson({ error: "conflict", current: before }, { status: 409 })
  }

  if (changed) {
    if (isArr) await pool.query(`UPDATE facilities SET ${field} = array_append(COALESCE(${field}, '{}'), $1) WHERE id = $2`, [stored, lead.facility_id])
    else await pool.query(`UPDATE facilities SET ${field} = $1 WHERE id = $2`, [value, lead.facility_id])
    const line = `${new Date().toISOString().slice(0, 10)} applied ${field}=${stored} to ${lead.name} (was ${Array.isArray(before) ? "[" + before.join(",") + "]" : before ?? "empty"}). Source: ${f.source_url}`
    const note = ((lead.result_note ? lead.result_note + "\n" : "") + line).slice(-2000)
    await pool.query("UPDATE research_leads SET result_note = $1, updated_at = now() WHERE id = $2", [note, leadId])
    for (const p of [`/palenques/${lead.slug}`, `/en/palenques/${lead.slug}`, "/palenques", "/en/palenques", "/maestras", "/en/maestras"]) {
      try { revalidatePath(p) } catch { /* ignore */ }
    }
    for (const p of ["/agaves/[slug]", "/en/agaves/[slug]"]) { try { revalidatePath(p, "page") } catch { /* ignore */ } }
  }
  return adminJson({ ok: true, changed, previous: before })
}
