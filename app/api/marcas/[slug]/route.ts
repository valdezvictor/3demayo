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
    return NextResponse.json(b)
  } catch (e) {
    console.error("marca detail failed", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "No se pudo cargar la marca" }, { status: 500 })
  }
}
