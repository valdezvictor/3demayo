import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { MEMBER_COOKIE, MEMBER_SECONDS, createMemberToken } from "@/lib/member"

export const dynamic = "force-dynamic"

const hits = new Map<string, number[]>() // tiny per-process rate limit: 8 tries per 10 minutes per IP
function limited(ip: string) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 600_000)
  arr.push(now); hits.set(ip, arr)
  if (hits.size > 5000) hits.clear()
  return arr.length > 8
}

// Join or sign back in with an email. Same response either way (nothing reveals whether an email is already a member).
export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
  if (limited(ip)) return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  let b: any
  try { b = await req.json() } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }) }
  if (typeof b?.website === "string" && b.website.trim()) return NextResponse.json({ ok: true }) // honeypot: bots fill it, people never see it
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : ""
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Escribe un correo válido" }, { status: 400 })
  const news = b?.newsletter === true
  try {
    const m = await getPool().query(
      `INSERT INTO members (email, newsletter_opt_in, source) VALUES ($1,$2,$3)
       ON CONFLICT (email) DO UPDATE SET last_seen_at = now(), newsletter_opt_in = members.newsletter_opt_in OR EXCLUDED.newsletter_opt_in
       RETURNING id`, [email, news, typeof b?.source === "string" ? b.source.slice(0, 60) : "brand-gate"])
    if (news) {
      await getPool().query(
        `INSERT INTO subscribers (email, name, source, is_active, created_at) VALUES ($1,NULL,'member-optin',true,NOW())
         ON CONFLICT (email) DO UPDATE SET is_active = true`, [email])
    }
    const token = createMemberToken(Number(m.rows[0].id))
    if (!token) return NextResponse.json({ error: "El acceso de miembros no está configurado" }, { status: 503 })
    const res = NextResponse.json({ ok: true })
    res.cookies.set(MEMBER_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MEMBER_SECONDS })
    return res
  } catch (e) {
    console.error("member join failed", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "No se pudo completar. Intenta de nuevo." }, { status: 500 })
  }
}

// Sign out of this browser.
export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(MEMBER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 })
  return res
}
