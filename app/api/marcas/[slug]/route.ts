import { NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { BRAND_COLS, PUBLIC_LINK, groupBrands } from "@/lib/brandsPublic"

export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  try {
    const { rows } = await getPool().query(
      `SELECT ${BRAND_COLS}
         FROM commercial_brands cb
         JOIN palenque_brand_links l ON l.brand_id = cb.id
         JOIN facilities f ON f.id = l.palenque_id
        WHERE cb.brand_slug = $1 AND ${PUBLIC_LINK}
        ORDER BY f.name`,
      [params.slug]
    )
    const b = groupBrands(rows)[0]
    if (!b) return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 })
    // Expressions: image only when a permission is recorded (the table enforces it); the permission details never leave the server.
    const ex = await getPool().query(
      `SELECT e.id, e.name, e.species, e.age_min, e.age_max, e.abv::float AS abv, e.source_url, e.image_file, e.image_alt,
              pf.slug AS palenque_slug, pf.name AS palenque_name
         FROM brand_expressions e
         JOIN commercial_brands cb ON cb.id = e.brand_id
         LEFT JOIN facilities pf ON pf.id = e.palenque_id AND pf.profile_mode <> 'basic' AND pf.duplicate_of IS NULL
              AND EXISTS (SELECT 1 FROM palenque_brand_links l WHERE l.brand_id = e.brand_id AND l.palenque_id = e.palenque_id AND l.link_level <> 'lead')
        WHERE cb.brand_slug = $1 AND e.is_public
        ORDER BY e.sort_order, lower(e.name)`, [params.slug])
    b.expressions = ex.rows.map(r => ({
      id: r.id, name: r.name, species: r.species, age_min: r.age_min, age_max: r.age_max, abv: r.abv,
      palenque_slug: r.palenque_slug, palenque_name: r.palenque_name, source_url: r.source_url,
      image_url: r.image_file ? `/media/brands/${r.image_file}` : null, image_alt: r.image_file ? r.image_alt : null,
    }))
    return NextResponse.json(b)
  } catch (e) {
    console.error("marca detail failed", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "No se pudo cargar la marca" }, { status: 500 })
  }
}
