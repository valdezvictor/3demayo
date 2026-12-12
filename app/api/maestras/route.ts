import { NextResponse } from "next/server"
import { Pool } from "pg"
import { pub } from "@/lib/profileMode"

const pool = new Pool({
  host: 'cv-prod-db.cyfiieky5gzb.us-west-1.rds.amazonaws.com',
  user: 'cvadmin', password: process.env.DB_PASSWORD,
  database: 'cafevivo_prod', port: 5432,
  ssl: { rejectUnauthorized: false }
})

export async function GET() {
  try {
    const result = await pool.query(`
      SELECT DISTINCT
        f.id, f.slug, f.name, f.facility_type,
        f.municipality, f.state,
        f.agave_species, ${pub("brand_labels")},
        ${pub("highlight_es")}, ${pub("highlight_en")},
        f.is_verified, ${pub("rating")}
      FROM facilities f
      LEFT JOIN palenque_brand_links pbl ON pbl.palenque_id = f.id
      LEFT JOIN commercial_brands cb ON cb.id = pbl.brand_id
      WHERE f.duplicate_of IS NULL AND (
        cb.is_women_led = true
        OR f.name ILIKE '%maestra%'
        OR f.name ILIKE '%hija%'
        OR f.name ILIKE '%guardiana%'
        OR f.highlight_es ILIKE '%maestra%'
        OR f.highlight_en ILIKE '%maestra%'
      )
      ORDER BY f.name
    `)
    return NextResponse.json({ total: result.rows.length, items: result.rows })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
