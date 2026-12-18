import { NextRequest, NextResponse } from "next/server"
import { adminEmails, safeNext, sendLoginLink } from "@/lib/loginLinks"
import { mailConfigured } from "@/lib/email"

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
  const purpose = b?.purpose === "admin" ? "admin" : "member"
  if (!mailConfigured()) return NextResponse.json({ error: "El envío de correos no está configurado todavía." }, { status: 503 })
  try {
    if (purpose === "member" || adminEmails().includes(email)) {
      await sendLoginLink(email, purpose, { newsletter: b?.newsletter === true, next: safeNext(b?.next) })
    }
  } catch (e) {
    console.error("login link failed", e instanceof Error ? e.name : "error") // no address, no link
    return NextResponse.json({ error: "No se pudo enviar el correo. Intenta de nuevo." }, { status: 502 })
  }
  return NextResponse.json({ ok: true })
}
