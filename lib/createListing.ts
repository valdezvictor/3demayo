import type { PoolClient } from "pg"

export const FACILITY_TYPES = ["palenque", "fabrica", "vinata"]

export function cleanName(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null
  const t = v.trim().replace(/\s+/g, " ").slice(0, max)
  return t === "" ? null : t
}
export function slugify(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80)
}

export type NewListing = { name: string; state: string; municipality: string; type: string; force: boolean }
export type CreateResult =
  | { ok: true; facility: { id: number; slug: string; name: string; municipality: string; state: string } }
  | { ok: false; duplicates: { id: number; name: string; municipality: string; state: string; slug: string }[] }

// Inside the caller's transaction. New listings start as a BASIC profile and Not verified:
// nothing is published that the producer has not published themselves.
export async function createBasicListing(client: PoolClient, n: NewListing): Promise<CreateResult> {
  if (!n.force) {
    const dup = await client.query(
      `SELECT id, name, municipality, state, slug FROM facilities
        WHERE duplicate_of IS NULL
          AND translate(lower(name),'áéíóúüñ','aeiouun') = translate(lower($1),'áéíóúüñ','aeiouun')
          AND (state = $2 OR municipality = $3) LIMIT 5`,
      [n.name, n.state, n.municipality]
    )
    if (dup.rows.length) return { ok: false, duplicates: dup.rows }
  }
  const base = slugify(n.name) || "palenque"
  let slug = base
  for (let i = 2; i < 50; i++) {
    const hit = await client.query(`SELECT 1 FROM facilities WHERE slug = $1`, [slug])
    if (!hit.rows.length) break
    slug = `${base}-${i}`
  }
  const ins = await client.query(
    `INSERT INTO facilities (name, slug, state, municipality, country, facility_type, profile_mode, profile_limited_at, verified_level)
     VALUES ($1,$2,$3,$4,'México',$5,'basic',now(),'none') RETURNING id, slug, name, municipality, state`,
    [n.name, slug, n.state, n.municipality, n.type]
  )
  return { ok: true, facility: ins.rows[0] }
}
