// app/api/agaves/[slug]/route.ts
// GET /api/agaves/:slug → full agave detail + associated facilities

import { NextRequest, NextResponse } from 'next/server'
import { Pool } from 'pg'
import { pub } from '@/lib/profileMode'

const pool = new Pool({
  host: 'cv-prod-db.cyfiieky5gzb.us-west-1.rds.amazonaws.com',
  user: 'cvadmin',
  password: process.env.DB_PASSWORD,
  database: 'cafevivo_prod',
  port: 5432,
  ssl: { rejectUnauthorized: false }
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params

  try {
    // ── 1. Fetch agave record from unified view ──────────────────────────
    const agaveResult = await pool.query(
      `SELECT
        al.*,
        -- ensamble component detail (NULL for single species)
        CASE
          WHEN al.record_type = 'Ensamble Blend' THEN (
            SELECT json_agg(
              json_build_object(
                'component_slug',    ec.component_slug,
                'typical_ratio_pct', ec.typical_ratio_pct,
                'role',              ec.role,
                'note',              ec.note,
                'common_name', (
                  SELECT a2.common_name FROM agaves a2
                  WHERE a2.slug = ec.component_slug
                )
              ) ORDER BY ec.typical_ratio_pct DESC NULLS LAST
            )
            FROM ensamble_compositions ec
            WHERE ec.ensamble_slug = al.slug
          )
          ELSE NULL
        END AS ensamble_components
      FROM agave_landraces al
      WHERE al.slug = $1`,
      [slug]
    )

    if (agaveResult.rows.length === 0) {
      return NextResponse.json({ error: 'Agave not found' }, { status: 404 })
    }

    const agave = agaveResult.rows[0]

    // ── 2. Fetch associated facilities (palenques that work this species) ─
    const facilitiesResult = await pool.query(
      `SELECT
        f.slug,
        f.name,
        f.state,
        f.municipality,
        f.facility_type,
        f.agave_species,
        f.dom_included,
        f.dom_eligible_municipality,
        f.crushing_method,
        f.crushing_method_detail,
        f.fermentation_vessel,
        f.distillation_vessel,
        f.distillation_apparatus,
        f.pit_fuel,
        ${pub("brand_labels")},
        ${pub("highlight_es")},
        ${pub("highlight_en")},
        ${pub("production_note")},
        ${pub("website")},
        ${pub("phone")},
        ${pub("rating")},
        ${pub("review_count")},
        f.is_verified,
        ${pub("google_maps_url")}
      FROM facilities f
      WHERE f.agave_species @> ARRAY[$1]::text[]
        AND f.duplicate_of IS NULL
      ORDER BY f.state, f.name`,
      [slug]
    )

    // ── 3. Sibling species in same taxonomic complex ──────────────────────
    const siblingsResult = await pool.query(
      `SELECT slug, variant_name, botanical_genus, scientific_name,
              gastronomy_category, record_type
       FROM agave_landraces
       WHERE taxonomic_complex = $1
         AND slug != $2
       ORDER BY variant_name
       LIMIT 8`,
      [agave.taxonomic_complex, slug]
    )

    return NextResponse.json({
      agave,
      facilities: facilitiesResult.rows,
      siblings: siblingsResult.rows
    })
  } catch (err) {
    console.error('GET /api/agaves/[slug] error:', err)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
