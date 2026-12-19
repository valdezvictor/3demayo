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
  if (palenqueName) {
    const q = `%${palenqueName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n").trim()}%`
    const fs = await pool.query(
      `SELECT f.name, f.municipality, f.state, EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = $1 AND l.palenque_id = f.id) AS linked
         FROM facilities f WHERE f.duplicate_of IS NULL AND ${N("f.name")} LIKE $2 ORDER BY linked DESC, f.name LIMIT 3`, [brandId, q])
    if (!fs.rows.length) notes.push(`The palenque they named ("${palenqueName}") is not in our registry.`)
    for (const r of fs.rows) {
      if (r.linked) { notes.push(`Named palenque matches ${r.name} (${r.municipality}, ${r.state}), already linked to this brand.`); strong = true }
      else { notes.push(`Named palenque resembles ${r.name} (${r.municipality}, ${r.state}) in our registry, but it is not linked to this brand.`); some = true }
    }
  }
  return { level: strong ? "high" : some ? "medium" : "low", notes }
}
