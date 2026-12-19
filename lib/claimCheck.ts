// Automatic, rule-based checks for an ownership request. No AI: every signal is a plain comparison, and an admin still decides.
import type { Pool } from "pg"
import { N } from "@/lib/brandsPublic"

const FREE = new Set(["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com", "me.com", "live.com", "aol.com", "proton.me", "protonmail.com", "yahoo.com.mx", "hotmail.es"])
const host = (u: string | null) => { try { return u ? new URL(u).hostname.toLowerCase().replace(/^www\./, "") : null } catch { return null } }

export async function checkClaim(pool: Pool, brandId: number, email: string, palenqueName: string | null): Promise<{ level: "high" | "medium" | "low"; notes: string[] }> {
  const notes: string[] = []; let strong = false, some = false
  const b = (await pool.query(`SELECT website_url, contact_email FROM commercial_brands WHERE id = $1`, [brandId])).rows[0]
  const dom = email.split("@")[1]
  const site = host(b?.website_url || null)
  if (FREE.has(dom)) notes.push(`Email is a free provider (${dom}); it cannot be checked against the brand's website.`)
  else if (site && (dom === site || site.endsWith("." + dom) || dom.endsWith("." + site))) { notes.push(`Email domain (${dom}) matches the brand's website (${site}).`); strong = true }
  else if (site) notes.push(`Email domain (${dom}) does not match the brand's website (${site}).`)
  const known = await pool.query(`SELECT 1 FROM brand_contacts WHERE brand_id = $1 AND lower(email) = $2 LIMIT 1`, [brandId, email])
  if ((b?.contact_email && b.contact_email.toLowerCase() === email) || known.rows[0]) { notes.push("Email matches a contact we already have for this brand."); strong = true }
  if (palenqueName) { const r = await palenqueNotes(pool, brandId, palenqueName); notes.push(...r.notes); if (r.linked) strong = true; else if (r.found) some = true }
  return { level: strong ? "high" : some ? "medium" : "low", notes }
}

// Looks the named palenque up in the registry and says whether it already lists this brand (and which others it lists).
export async function palenqueNotes(pool: Pool, brandId: number, palenqueName: string): Promise<{ notes: string[]; found: boolean; linked: boolean }> {
  const notes: string[] = []; let found = false, linked = false
  const q = `%${palenqueName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n").trim()}%`
  const fs = await pool.query(
    `SELECT f.id, f.name, f.municipality, f.state, EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = $1 AND l.palenque_id = f.id) AS linked
       FROM facilities f WHERE f.duplicate_of IS NULL AND ${N("f.name")} LIKE $2 ORDER BY linked DESC, f.name LIMIT 3`, [brandId, q])
  if (!fs.rows.length) notes.push(`The palenque they named ("${palenqueName}") is not in our registry. Check it, and add it if it is real.`)
  for (const r of fs.rows) {
    found = true
    const others = (await pool.query(`SELECT cb.brand_name FROM palenque_brand_links l JOIN commercial_brands cb ON cb.id = l.brand_id WHERE l.palenque_id = $1 AND l.brand_id <> $2 ORDER BY cb.brand_name LIMIT 6`, [r.id, brandId])).rows.map((x: any) => x.brand_name)
    const where = `${r.name} (${r.municipality}, ${r.state})`
    if (r.linked) { linked = true; notes.push(`${where} already lists this brand.`) }
    else notes.push(`${where} is in our registry but does not list this brand yet.`)
    if (others.length) notes.push(`${r.name} currently lists: ${others.join(", ")}.`)
  }
  return { notes, found, linked }
}
