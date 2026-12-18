import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { BRAND_COLS, PUBLIC_LINK, PUBLIC_JOIN, BRAND_PUBLIC, N, normQ, groupBrands } from "@/lib/brandsPublic"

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
    // Brands found through a public palenque link, plus brands the admin switched on that have no confirmed palenque (only matched by brand name; they have no state).
    const nameParams = [...params]
    let own = `cb.show_publicly`
    if (q) { own += ` AND ${N("cb.brand_name")} LIKE $${nameParams.indexOf(`%${q}%`) + 1}` }
    if (state) own += ` AND false`
    if (type) own += ` AND cb.brand_type = $${nameParams.indexOf(type) + 1}`
    const { rows } = await getPool().query(
      `SELECT ${BRAND_COLS}
         FROM commercial_brands cb
         ${PUBLIC_JOIN}
        WHERE ${BRAND_PUBLIC}
          AND (cb.id IN (SELECT cb2.id FROM commercial_brands cb2
                          JOIN palenque_brand_links l2 ON l2.brand_id = cb2.id
                          JOIN facilities f2 ON f2.id = l2.palenque_id
                         WHERE ${inner.join(" AND ")})
               OR (${own}))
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
