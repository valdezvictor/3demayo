import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

const TYPES = ["source_check", "spirit_type_check", "duplicate_check", "dom_check", "data_fix", "contact_lookup", "other"]
const STATUSES = ["new", "checking", "works", "dead_end", "applied"]

function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null
  const t = v.trim().slice(0, max)
  return t === "" ? null : t
}
function cleanUrl(v: unknown): string | null | undefined {
  // undefined = invalid, null = empty
  const t = cleanText(v, 1000)
  if (t === null) return null
  return /^https?:\/\/\S+$/i.test(t) ? t : undefined
}

export async function GET(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  const status = req.nextUrl.searchParams.get("status")
  const params: string[] = []
  let where = ""
  if (status && STATUSES.includes(status)) {
    params.push(status)
    where = "WHERE l.status = $1"
  }
  try {
    const { rows } = await getPool().query(
      `SELECT l.id, l.facility_id, l.title, l.lead_type, l.source_url, l.note, l.status, l.result_note,
              l.created_by, l.checked_at, l.created_at, l.updated_at, l.enrichment, l.enriched_at, l.pasted_text,
              f.name AS facility_name, f.municipality, f.state, f.slug AS facility_slug,
              f.verified_level, f.verified_at, f.verified_note
         FROM research_leads l
         LEFT JOIN facilities f ON f.id = l.facility_id
         ${where}
        ORDER BY CASE l.status WHEN 'new' THEN 0 WHEN 'checking' THEN 1 WHEN 'works' THEN 2 WHEN 'dead_end' THEN 3 ELSE 4 END,
                 l.updated_at DESC
        LIMIT 500`,
      params
    )
    return adminJson(rows)
  } catch (e) {
    console.error("research-leads GET failed", e)
    return adminJson({ error: "Could not load leads (has migration 004 been run?)" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const title = cleanText(b?.title, 200)
  if (!title) return adminJson({ error: "Title is required" }, { status: 400 })
  const leadType = TYPES.includes(b?.lead_type) ? b.lead_type : "other"
  const url = cleanUrl(b?.source_url)
  if (url === undefined) return adminJson({ error: "Source URL must start with http:// or https://" }, { status: 400 })
  const facilityId = Number.isInteger(b?.facility_id) ? b.facility_id : null
  try {
    const { rows } = await getPool().query(
      `INSERT INTO research_leads (facility_id, title, lead_type, source_url, note)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [facilityId, title, leadType, url, cleanText(b?.note, 2000)]
    )
    return adminJson({ ok: true, id: rows[0].id }, { status: 201 })
  } catch (e: any) {
    console.error("research-leads POST failed", e)
    const msg = e?.code === "23503" ? "That listing does not exist" : "Could not save the lead"
    return adminJson({ error: msg }, { status: 400 })
  }
}

export async function PATCH(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  // bigserial ids arrive from pg as strings, so accept numeric strings too
  const rowId = Number(b?.id)
  if (!Number.isInteger(rowId) || rowId < 1) return adminJson({ error: "id is required" }, { status: 400 })

  const sets: string[] = []
  const vals: unknown[] = []
  const add = (col: string, v: unknown) => { vals.push(v); sets.push(`${col} = $${vals.length}`) }

  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return adminJson({ error: "Invalid status" }, { status: 400 })
    add("status", b.status)
    if (b.status === "works" || b.status === "dead_end" || b.status === "applied") sets.push("checked_at = now()")
  }
  if (b.result_note !== undefined) add("result_note", cleanText(b.result_note, 2000))
  if (b.note !== undefined) add("note", cleanText(b.note, 2000))
  if (b.title !== undefined) {
    const t = cleanText(b.title, 200)
    if (!t) return adminJson({ error: "Title cannot be empty" }, { status: 400 })
    add("title", t)
  }
  if (b.source_url !== undefined) {
    const u = cleanUrl(b.source_url)
    if (u === undefined) return adminJson({ error: "Source URL must start with http:// or https://" }, { status: 400 })
    add("source_url", u)
    // A different URL makes the old AI findings stale: clear them so nothing from the wrong page is applied by mistake.
    const i = vals.length
    sets.push(`enrichment = CASE WHEN source_url IS DISTINCT FROM $${i} THEN NULL ELSE enrichment END`)
    sets.push(`enriched_at = CASE WHEN source_url IS DISTINCT FROM $${i} THEN NULL ELSE enriched_at END`)
  }
  if (b.pasted_text !== undefined) {
    const t = typeof b.pasted_text === "string" ? b.pasted_text.replace(/\r\n/g, "\n").trim() : ""
    if (t.length > 20000) return adminJson({ error: "Pasted text is limited to 20,000 characters. Paste only the About / contact sections." }, { status: 400 })
    add("pasted_text", t === "" ? null : t)
  }
  if (b.lead_type !== undefined) {
    if (!TYPES.includes(b.lead_type)) return adminJson({ error: "Invalid lead type" }, { status: 400 })
    add("lead_type", b.lead_type)
  }
  if (b.facility_id !== undefined) {
    if (b.facility_id === null) add("facility_id", null)
    else {
      const fid = Number(b.facility_id)
      if (!Number.isInteger(fid) || fid < 1) return adminJson({ error: "Invalid listing" }, { status: 400 })
      add("facility_id", fid)
    }
  }
  if (sets.length === 0) return adminJson({ error: "Nothing to update" }, { status: 400 })
  sets.push("updated_at = now()")
  vals.push(rowId)
  try {
    const r = await getPool().query(`UPDATE research_leads SET ${sets.join(", ")} WHERE id = $${vals.length}`, vals)
    if (r.rowCount === 0) return adminJson({ error: "Lead not found" }, { status: 404 })
    return adminJson({ ok: true })
  } catch (e: any) {
    console.error("research-leads PATCH failed", e)
    return adminJson({ error: e?.code === "23503" ? "That listing does not exist" : "Could not update the lead" }, { status: e?.code === "23503" ? 400 : 500 })
  }
}
