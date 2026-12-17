import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { BRAND_COLS, PUBLIC_LINK, N, normQ, groupBrands } from "@/lib/brandsPublic"

export const dynamic = "force-dynamic"

// Public brand search: by brand name, maestro, palenque name or municipality (accent-insensitive).
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams
  const q = normQ((sp.get("q") || "").slice(0, 80))
  const state = (sp.get("state") || "").slice(0, 40)
  const type = (sp.get("type") || "").slice(0, 30)
  const params: unknown[] = []
  const inner: string[] = [PUBLIC_LINK.replace(/\bl\./g, "l2.").replace(/\bf\./g, "f2.")]
  if (q) { params.push(`%${q}%`); const i = params.length
    inner.push(`(${N("cb2.brand_name")} LIKE $${i} OR ${N("coalesce(l2.maestro_name,'')")} LIKE $${i} OR ${N("f2.name")} LIKE $${i} OR ${N("f2.municipality")} LIKE $${i})`) }
  if (state) { params.push(state); inner.push(`f2.state = $${params.length}`) }
  if (type) { params.push(type); inner.push(`cb2.brand_type = $${params.length}`) }
  try {
    const { rows } = await getPool().query(
      `SELECT ${BRAND_COLS}
         FROM commercial_brands cb
         JOIN palenque_brand_links l ON l.brand_id = cb.id
         JOIN facilities f ON f.id = l.palenque_id
        WHERE ${PUBLIC_LINK}
          AND cb.id IN (SELECT cb2.id FROM commercial_brands cb2
                          JOIN palenque_brand_links l2 ON l2.brand_id = cb2.id
                          JOIN facilities f2 ON f2.id = l2.palenque_id
                         WHERE ${inner.join(" AND ")})
        ORDER BY lower(cb.brand_name), f.name`,
      params
    )
    const items = groupBrands(rows)
    return NextResponse.json({ total: items.length, items })
  } catch (e) {
    console.error("marcas list failed", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "No se pudo cargar las marcas" }, { status: 500 })
  }
}
