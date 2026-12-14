import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"

// PRIVATE DATA. Every handler is admin-only and responses are never cached.
// Contact rows live only in facility_contacts: never in facilities, public routes, the repo or research prompts.

const OUTREACH = ["not_contacted", "contacted", "replied", "claimed", "declined", "do_not_contact"]
const CONSENT = ["none", "contact_ok", "listing_ok", "both"]
const SOURCES = ["business_website", "business_social_profile", "self_submitted", "met_in_person", "referral", "other"]

function text(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null
  const t = v.trim().slice(0, max)
  return t === "" ? null : t
}
function email(v: unknown): string | null | undefined {
  const t = text(v, 200)
  if (t === null) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t) ? t.toLowerCase() : undefined
}
function instagram(v: unknown): string | null | undefined {
  let t = text(v, 200)
  if (t === null) return null
  t = t.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "")
  return /^[A-Za-z0-9._]{1,30}$/.test(t) ? t : undefined
}
function facebook(v: unknown): string | null | undefined {
  const t = text(v, 500)
  if (t === null) return null
  return /^https:\/\/([a-z0-9-]+\.)?(facebook|fb)\.com\/\S+$/i.test(t) ? t : undefined
}
function phone(v: unknown): string | null | undefined {
  const t = text(v, 40)
  if (t === null) return null
  return /^[0-9+()\-\s.]{6,40}$/.test(t) ? t : undefined
}

export async function GET(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  const status = req.nextUrl.searchParams.get("status")
  const params: string[] = []
  let where = ""
  if (status && OUTREACH.includes(status)) {
    params.push(status)
    where = "WHERE c.outreach_status = $1"
  }
  try {
    const { rows } = await getPool().query(
      `SELECT c.id, c.facility_id, c.owner_name, c.contact_email, c.whatsapp, c.instagram_handle, c.facebook_url,
              c.contact_source, c.invite_hook_es, c.invite_hook_en, c.consent_status, c.outreach_status, c.last_contacted_at, c.notes, c.updated_at,
              f.name AS facility_name, f.municipality, f.state, f.slug AS facility_slug, f.profile_mode,
              f.verified_level, f.verified_at, f.verified_note
         FROM facility_contacts c
         JOIN facilities f ON f.id = c.facility_id
         ${where}
        ORDER BY c.updated_at DESC
        LIMIT 500`,
      params
    )
    return adminJson(rows)
  } catch (e) {
    console.error("contacts GET failed", e)
    return adminJson({ error: "Could not load contacts" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  if (!Number.isInteger(b?.facility_id)) return adminJson({ error: "Pick a listing first" }, { status: 400 })

  const em = email(b.contact_email)
  if (em === undefined) return adminJson({ error: "That email does not look valid" }, { status: 400 })
  const ig = instagram(b.instagram_handle)
  if (ig === undefined) return adminJson({ error: "Instagram should be a handle like name or @name" }, { status: 400 })
  const fb = facebook(b.facebook_url)
  if (fb === undefined) return adminJson({ error: "Facebook link must start with https:// and be on facebook.com" }, { status: 400 })
  const wa = phone(b.whatsapp)
  if (wa === undefined) return adminJson({ error: "WhatsApp should be digits, spaces, + or -" }, { status: 400 })
  const source = SOURCES.includes(b.contact_source) ? b.contact_source : "other"
  if (!em && !ig && !fb && !wa) return adminJson({ error: "Add at least one way to reach them" }, { status: 400 })

  try {
    const { rows } = await getPool().query(
      `INSERT INTO facility_contacts
         (facility_id, owner_name, contact_email, whatsapp, instagram_handle, facebook_url, contact_source, notes, invite_hook_es, invite_hook_en)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [b.facility_id, text(b.owner_name, 200), em, wa, ig, fb, source, text(b.notes, 2000), text(b.invite_hook_es, 400), text(b.invite_hook_en, 400)]
    )
    return adminJson({ ok: true, id: rows[0].id }, { status: 201 })
  } catch (e: any) {
    console.error("contacts POST failed", e)
    return adminJson({ error: e?.code === "23503" ? "That listing does not exist" : "Could not save the contact" }, { status: 400 })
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

  if (b.action === "mark_contacted") {
    sets.push("last_contacted_at = now()")
    sets.push("outreach_status = CASE WHEN outreach_status = 'not_contacted' THEN 'contacted' ELSE outreach_status END")
  }
  if (b.outreach_status !== undefined) {
    if (!OUTREACH.includes(b.outreach_status)) return adminJson({ error: "Invalid outreach status" }, { status: 400 })
    add("outreach_status", b.outreach_status)
  }
  if (b.consent_status !== undefined) {
    if (!CONSENT.includes(b.consent_status)) return adminJson({ error: "Invalid consent status" }, { status: 400 })
    add("consent_status", b.consent_status)
    if (b.consent_status !== "none") sets.push("consent_at = COALESCE(consent_at, now())")
  }
  if (b.notes !== undefined) add("notes", text(b.notes, 2000))
  if (b.owner_name !== undefined) add("owner_name", text(b.owner_name, 200))
  if (b.invite_hook_es !== undefined) add("invite_hook_es", text(b.invite_hook_es, 400))
  if (b.invite_hook_en !== undefined) add("invite_hook_en", text(b.invite_hook_en, 400))
  if (b.contact_email !== undefined) { const v = email(b.contact_email); if (v === undefined) return adminJson({ error: "Invalid email" }, { status: 400 }); add("contact_email", v) }
  if (b.instagram_handle !== undefined) { const v = instagram(b.instagram_handle); if (v === undefined) return adminJson({ error: "Invalid Instagram handle" }, { status: 400 }); add("instagram_handle", v) }
  if (b.facebook_url !== undefined) { const v = facebook(b.facebook_url); if (v === undefined) return adminJson({ error: "Invalid Facebook link" }, { status: 400 }); add("facebook_url", v) }
  if (b.whatsapp !== undefined) { const v = phone(b.whatsapp); if (v === undefined) return adminJson({ error: "Invalid WhatsApp number" }, { status: 400 }); add("whatsapp", v) }
  if (sets.length === 0) return adminJson({ error: "Nothing to update" }, { status: 400 })

  sets.push("updated_at = now()")
  vals.push(rowId)
  try {
    const r = await getPool().query(`UPDATE facility_contacts SET ${sets.join(", ")} WHERE id = $${vals.length}`, vals)
    if (r.rowCount === 0) return adminJson({ error: "Contact not found" }, { status: 404 })
    return adminJson({ ok: true })
  } catch (e) {
    console.error("contacts PATCH failed", e)
    return adminJson({ error: "Could not update the contact" }, { status: 500 })
  }
}

// Removal requests: a contact can be deleted outright.
export async function DELETE(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  const id = Number(req.nextUrl.searchParams.get("id"))
  if (!Number.isInteger(id)) return adminJson({ error: "id is required" }, { status: 400 })
  try {
    const r = await getPool().query("DELETE FROM facility_contacts WHERE id = $1", [id])
    return r.rowCount === 0 ? adminJson({ error: "Contact not found" }, { status: 404 }) : adminJson({ ok: true })
  } catch (e) {
    console.error("contacts DELETE failed", e)
    return adminJson({ error: "Could not delete the contact" }, { status: 500 })
  }
}
