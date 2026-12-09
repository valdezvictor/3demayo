// app/api/agaves/route.ts
// GET /api/agaves — listing with filter params
// ?category=raw-bar-ceviche&group=karwinskii&silvestre=true&search=tobala&limit=50

import { NextRequest, NextResponse } from 'next/server'
import { Pool } from 'pg'

const pool = new Pool({
  host: 'cv-prod-db.cyfiieky5gzb.us-west-1.rds.amazonaws.com',
  user: 'cvadmin',
  password: process.env.DB_PASSWORD,
  database: 'cafevivo_prod',
  port: 5432,
  ssl: { rejectUnauthorized: false }
})

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const category    = searchParams.get('category')
  const group       = searchParams.get('group')       // taxonomic_complex
  const silvestre   = searchParams.get('silvestre')
  const genus       = searchParams.get('genus')       // 'Agave' | 'Dasylirion'
  const search      = searchParams.get('search')
  const limit       = Math.min(Number(searchParams.get('limit') || '100'), 200)

  const conditions: string[] = ['1=1']
  const values: unknown[] = []
  let idx = 1

  if (category) {
    conditions.push(`gastronomy_category = $${idx++}`)
    values.push(category)
  }
  if (group) {
    conditions.push(`taxonomic_complex ILIKE $${idx++}`)
    values.push(`%${group}%`)
  }
  if (genus) {
    conditions.push(`botanical_genus = $${idx++}`)
    values.push(genus)
  }
  if (silvestre === 'true') {
    // cultivation_status contains 'Wild' for silvestre entries
    conditions.push(`cultivation_status ILIKE '%Wild%'`)
  }
  if (search) {
    conditions.push(
      `(variant_name ILIKE $${idx} OR scientific_name ILIKE $${idx} OR
        $${idx} = ANY(local_synonyms) OR taxonomic_complex ILIKE $${idx})`
    )
    values.push(`%${search}%`)
    idx++
  }

  const where = conditions.join(' AND ')

  try {
    const result = await pool.query(
      `SELECT
        slug, variant_name, botanical_genus, scientific_name,
        taxonomic_complex, record_type, local_synonyms,
        cultivation_status, harvest_age_min, harvest_age_max,
        iucn_conservation_status, primary_states,
        gastronomy_category, gastronomy_pairing_tags, flavor_tags,
        governing_nom, reproductive_biology,
        distillation_passes, saponin_risk,
        market_share_pct, description_es, description_en
      FROM agave_landraces
      WHERE ${where}
      ORDER BY
        botanical_genus DESC,          -- Agave before Dasylirion
        CASE record_type
          WHEN 'Ensamble Blend' THEN 1
          WHEN 'Non-Agave Spirit Species' THEN 2
          ELSE 0
        END,
        variant_name
      LIMIT $${idx}`,
      [...values, limit]
    )

    // Also return gastronomy buckets for filter chips
    const bucketsResult = await pool.query(
      `SELECT bucket_id, bucket_label_en, bucket_label_es, species_count
       FROM gastronomy_filter_buckets
       ORDER BY species_count DESC`
    )

    // Return distinct taxonomic groups for the group filter
    const groupsResult = await pool.query(
      `SELECT DISTINCT taxonomic_complex
       FROM agave_landraces
       WHERE taxonomic_complex IS NOT NULL
       ORDER BY taxonomic_complex`
    )

    return NextResponse.json({
      agaves:   result.rows,
      total:    result.rowCount,
      buckets:  bucketsResult.rows,
      groups:   groupsResult.rows.map((r: { taxonomic_complex: string }) => r.taxonomic_complex)
    })
  } catch (err) {
    console.error('GET /api/agaves error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
