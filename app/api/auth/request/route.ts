import { NextRequest, NextResponse } from "next/server"
import { adminEmails, safeNext, sendLoginLink } from "@/lib/loginLinks"
import { mailConfigured } from "@/lib/email"
import { getPool } from "@/app/lib/db"

export const dynamic = "force-dynamic"

const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 600_000)
  a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear()
  return a.length > 8
}

// Asks for a sign-in link. The answer is identical whether or not the address is known, so it cannot be used to find out who is a member or an admin.
export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
  if (limited(ip)) return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  let b: any
  try { b = await req.json() } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }) }
  if (typeof b?.website === "string" && b.website.trim()) return NextResponse.json({ ok: true })
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : ""
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Escribe un correo válido" }, { status: 400 })
  const purpose: "admin" | "owner" | "member" = b?.purpose === "admin" ? "admin" : b?.purpose === "owner" ? "owner" : "member"
  if (!mailConfigured()) return NextResponse.json({ error: "El envío de correos no está configurado todavía." }, { status: 503 })
  try {
    let allowed = purpose === "member" || (purpose === "admin" && adminEmails().includes(email))
    if (purpose === "owner") allowed = (await getPool().query(`SELECT 1 FROM brand_owners WHERE email = $1 UNION ALL SELECT 1 FROM palenque_owners WHERE email = $1 LIMIT 1`, [email])).rows.length > 0
    if (allowed) {
      await sendLoginLink(email, purpose, { newsletter: purpose === "member" && b?.newsletter === true, next: safeNext(b?.next) })
    }
  } catch (e) {
    console.error("login link failed", e instanceof Error ? e.name : "error") // no address, no link
    return NextResponse.json({ error: "No se pudo enviar el correo. Intenta de nuevo." }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}
