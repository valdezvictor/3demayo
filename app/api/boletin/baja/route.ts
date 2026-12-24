import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { newsletterEmail } from "@/lib/newsletter"

export const dynamic = "force-dynamic"
// POST: unsubscribe from the newsletter. Token in the JSON body ({t}) or in ?t= (the one-click header from Gmail/Apple Mail posts to the link itself).
export async function POST(req: NextRequest) {
  let t = req.nextUrl.searchParams.get("t") || ""
  if (!t) { try { const b = await req.json(); if (typeof b?.t === "string") t = b.t } catch { /* form post from the mail app has no JSON */ } }
  const email = newsletterEmail(t)
  if (!email) return NextResponse.json({ error: "Enlace inválido" }, { status: 400 })
  const pool = getPool()
  await pool.query(`UPDATE subscribers SET is_active = false WHERE lower(email) = $1`, [email])
  await pool.query(`UPDATE members SET newsletter_opt_in = false WHERE lower(email) = $1`, [email])
  return NextResponse.json({ ok: true })
}
