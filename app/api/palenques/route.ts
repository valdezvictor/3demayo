// app/api/palenques/route.ts
// Rewritten to query `facilities` table (canonical data source)
// Replaces the old `palenques` table query

import { NextResponse } from "next/server"
import { Pool } from "pg"
import { pub } from "@/lib/profileMode"

const pool = new Pool({
  host: 'cv-prod-db.cyfiieky5gzb.us-west-1.rds.amazonaws.com',
  user: 'cvadmin',
  password: process.env.DB_PASSWORD,
  database: 'cafevivo_prod',
  port: 5432,
  ssl: { rejectUnauthorized: false }
})

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const state    = searchParams.get("state")
  const search   = searchParams.get("search")
  const ftype    = searchParams.get("type")   // palenque | fabrica | vinata
  const verified = searchParams.get("verified") // "true" to filter

  const filters: string[] = ["f.duplicate_of IS NULL"]  // hide retired duplicate listings
  const params: unknown[]  = []
  let idx = 1

  if (state) {
    filters.push(`f.state = $${idx++}`)
    params.push(state)
  }
  if (ftype) {
    filters.push(`f.facility_type = $${idx++}`)
    params.push(ftype)
  }
  if (verified === "true") {
    filters.push(`f.is_verified = true`)
  }
  if (search) {
    filters.push(`(
      f.name        ILIKE $${idx}   OR
      f.municipality ILIKE $${idx}  OR
      f.state        ILIKE $${idx}  OR
      (f.profile_mode <> 'basic' AND EXISTS (
        SELECT 1 FROM unnest(f.brand_labels) bl
        WHERE bl ILIKE $${idx}
      )) OR
      EXISTS (
        SELECT 1 FROM unnest(f.agave_species) sp
        WHERE sp ILIKE $${idx}
      )
    )`)
    params.push(`%${search}%`)
    idx++
  }

  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : ""

  try {
    const result = await pool.query(`
      SELECT
        f.id,
        f.slug,
        f.name            AS palenque_name,
        f.facility_type   AS production_method,
        f.municipality,
        f.state,
        f.country,
        f.agave_species,
        ${pub("brand_labels")},
        f.crushing_method,
        f.pit_fuel,
        f.dom_included,
        f.dom_eligible_municipality,
        ${pub("highlight_es", "description_es")},
        ${pub("highlight_en", "description_en")},
        ${pub("production_note", "maestro_name")},
        ${pub("website")},
        ${pub("rating")},
        ${pub("review_count")},
        f.is_verified,
        f.is_open         AS is_active,
        ${pub("google_maps_url")},
        f.created_at
      FROM facilities f
      ${where}
      ORDER BY
        f.state,
        f.name
    `, params)

    return NextResponse.json({
      total: result.rows.length,
      items: result.rows
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error("Palenques API error:", msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
