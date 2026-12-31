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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const facilityResult = await pool.query(`
      SELECT
        f.id, f.slug, f.name, f.facility_type,
        f.municipality, f.state, f.country,
        ${pub("google_maps_url")}, ${pub("website")}, ${pub("phone")},
        ${pub("rating")}, ${pub("review_count")},
        f.crushing_method, f.crushing_method_detail,
        f.fermentation_vessel, f.distillation_vessel,
        f.distillation_apparatus, f.pit_fuel,
        f.agave_species, ${pub("brand_labels")},
        ${pub("highlight_es")}, ${pub("highlight_en")}, ${pub("production_note")},
        f.profile_mode,
        f.is_verified, f.verified_level, to_char(f.verified_at, 'YYYY-MM') AS verified_on, f.dom_included, f.dom_eligible_municipality,
        f.created_at, f.duplicate_of
      FROM facilities f
      WHERE f.slug = $1
    `, [(await params).slug])

    if (facilityResult.rows.length === 0) {
      return NextResponse.json({ error: "Palenque not found" }, { status: 404 })
    }

    const facility = facilityResult.rows[0]

    // Retired duplicate: point callers at the kept listing so old URLs keep working
    if (facility.duplicate_of) {
      const keeper = await pool.query(
        `SELECT slug FROM facilities WHERE id = $1 AND duplicate_of IS NULL`,
        [facility.duplicate_of]
      )
      if (keeper.rows[0]) {
        return NextResponse.json({ redirect_to: keeper.rows[0].slug })
      }
    }

    let brands: unknown[] = []
    try {
      if (facility.profile_mode === "basic") throw new Error("basic profile: brands hidden")
      const brandsResult = await pool.query(`
        SELECT
          cb.id, cb.brand_slug, cb.brand_name,
          cb.website_url, cb.is_women_led,
          pbl.relationship_type
        FROM palenque_brand_links pbl
        JOIN commercial_brands cb ON cb.id = pbl.brand_id
        WHERE pbl.palenque_id = $1 AND pbl.link_level <> 'lead'
        ORDER BY cb.brand_name
      `, [facility.id])
      brands = brandsResult.rows
    } catch (e) {
      // brands join is optional, but log so a bad column name can't fail silently again
      if (facility.profile_mode !== "basic") console.error("Palenque brands lookup failed:", e instanceof Error ? e.message : e)
    }

    return NextResponse.json({ ...facility, brands })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error("Palenque detail API error:", msg)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
