import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { MEMBER_COOKIE, FLAG_COOKIE, currentMemberId } from "@/lib/member"
import { BRAND_PUBLIC, PUBLIC_JOIN } from "@/lib/brandsPublic"

export const dynamic = "force-dynamic"
const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "Cache-Control": "no-store" } })
const MAX_FAVS = 200

// The signed-in member: account, newsletter state, and saved shelf.
export async function GET() {
  const id = currentMemberId(); if (!id) return json({ error: "Sign in" }, 401)
  const pool = getPool()
  const m = (await pool.query(`SELECT email, newsletter_opt_in, created_at FROM members WHERE id = $1`, [id])).rows[0]
  if (!m) return json({ error: "Sign in" }, 401)
  const favs = await pool.query(
    `SELECT fv.kind, fv.slug, fv.created_at,
            CASE fv.kind WHEN 'palenque' THEN f.name ELSE cb.brand_name END AS name,
            CASE fv.kind WHEN 'palenque' THEN concat_ws(', ', f.municipality, f.state) ELSE NULL END AS sub
       FROM member_favorites fv
       LEFT JOIN facilities f ON fv.kind = 'palenque' AND f.slug = fv.slug AND f.duplicate_of IS NULL
       LEFT JOIN commercial_brands cb ON fv.kind = 'brand' AND cb.brand_slug = fv.slug
      WHERE fv.member_id = $1 ORDER BY fv.created_at DESC`, [id])
  return json({ email: m.email, newsletter: m.newsletter_opt_in, since: m.created_at, favorites: favs.rows.filter(r => r.name) })
}

// action: newsletter {on} | fav_add {kind, slug} | fav_remove {kind, slug} | delete_account
export async function POST(req: NextRequest) {
  const id = currentMemberId(); if (!id) return json({ error: "Sign in" }, 401)
  let b: any; try { b = await req.json() } catch { return json({ error: "Invalid JSON" }, 400) }
  const pool = getPool()
  const me = (await pool.query(`SELECT email FROM members WHERE id = $1`, [id])).rows[0]
  if (!me) return json({ error: "Sign in" }, 401)

  if (b.action === "newsletter") {
    const on = b.on === true
    await pool.query(`UPDATE members SET newsletter_opt_in = $2 WHERE id = $1`, [id, on])
    if (on) await pool.query(`INSERT INTO subscribers (email,name,source,is_active,created_at) VALUES ($1,NULL,'member-optin',true,NOW()) ON CONFLICT (email) DO UPDATE SET is_active = true`, [me.email])
    else await pool.query(`UPDATE subscribers SET is_active = false WHERE lower(email) = $1`, [me.email])
    return json({ ok: true, newsletter: on })
  }

  if (b.action === "fav_add" || b.action === "fav_remove") {
    const kind = b.kind === "brand" ? "brand" : b.kind === "palenque" ? "palenque" : null
    const slug = typeof b.slug === "string" && /^[a-z0-9][a-z0-9-]{0,118}$/.test(b.slug) ? b.slug : null
    if (!kind || !slug) return json({ error: "Invalid item" }, 400)
    if (b.action === "fav_remove") { await pool.query(`DELETE FROM member_favorites WHERE member_id=$1 AND kind=$2 AND slug=$3`, [id, kind, slug]); return json({ ok: true, saved: false }) }
    const exists = kind === "palenque"
      ? await pool.query(`SELECT 1 FROM facilities WHERE slug = $1 AND duplicate_of IS NULL`, [slug])
      : await pool.query(`SELECT 1 FROM commercial_brands cb ${PUBLIC_JOIN} WHERE cb.brand_slug = $1 AND ${BRAND_PUBLIC} LIMIT 1`, [slug])
    if (!exists.rows[0]) return json({ error: "Not found" }, 404)
    const n = (await pool.query(`SELECT count(*)::int n FROM member_favorites WHERE member_id = $1`, [id])).rows[0].n
    if (n >= MAX_FAVS) return json({ error: "Your shelf is full" }, 409)
    await pool.query(`INSERT INTO member_favorites (member_id, kind, slug) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [id, kind, slug])
    return json({ ok: true, saved: true })
  }

  if (b.action === "delete_account") {
    await pool.query(`UPDATE subscribers SET is_active = false WHERE lower(email) = $1`, [me.email])
    await pool.query(`DELETE FROM members WHERE id = $1`, [id])
    const res = NextResponse.json({ ok: true })
    res.cookies.set(MEMBER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 }); res.cookies.set(FLAG_COOKIE, "", { path: "/", maxAge: 0 })
    return res
  }
  return json({ error: "Unknown action" }, 400)
}

// Sign out of this browser.
export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(MEMBER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 })
  res.cookies.set(FLAG_COOKIE, "", { path: "/", maxAge: 0 })
  return res
}
