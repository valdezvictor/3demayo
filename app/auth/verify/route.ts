import { NextRequest, NextResponse } from "next/server"
import { consumeToken, safeNext, siteUrl, tokenLooksValid } from "@/lib/loginLinks"
import { getPool } from "@/app/lib/db"
import { ADMIN_COOKIE, ADMIN_SESSION_SECONDS, createSessionToken } from "@/lib/adminAuth"
import { MEMBER_COOKIE, MEMBER_SECONDS, FLAG_COOKIE, createMemberToken } from "@/lib/member"
import { OWNER_COOKIE, OWNER_SECONDS, createOwnerToken } from "@/lib/owner"

export const dynamic = "force-dynamic"
const page = (body: string, status = 200) => new NextResponse(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>3deMayo</title>
<body style="margin:0;background:#0b0a08;color:#e8e0d0;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:1rem">
<div style="max-width:24rem;text-align:center">${body}</div>`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } })

// GET only shows a button. Mail scanners that pre-open links therefore cannot burn the one-time token.
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") || ""
  if (!(await tokenLooksValid(token))) return page(`<h1 style="font-weight:400">Enlace vencido</h1><p>Este enlace ya se usó o venció. Pide uno nuevo.</p><p><a style="color:#c8832a" href="/">Volver a 3deMayo</a></p>`, 410)
  return page(`<h1 style="font-weight:400">Entrar a 3deMayo</h1><form method="POST" action="/auth/verify"><input type="hidden" name="token" value="${token.replace(/[^A-Za-z0-9_-]/g, "")}"><button style="background:#c8832a;border:0;padding:.8rem 1.6rem;font-size:1rem;cursor:pointer">Continuar</button></form>`)
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  const row = await consumeToken(String(form?.get("token") || ""))
  if (!row) return page(`<h1 style="font-weight:400">Enlace vencido</h1><p>Este enlace ya se usó o venció. Pide uno nuevo.</p><p><a style="color:#c8832a" href="/">Volver a 3deMayo</a></p>`, 410)
  const base = siteUrl()
  if (row.purpose === "admin") {
    const t = createSessionToken()
    if (!t) return page(`<p>El acceso de administración no está configurado.</p>`, 503)
    const res = NextResponse.redirect(`${base}/admin`, 303)
    res.cookies.set(ADMIN_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: ADMIN_SESSION_SECONDS, path: "/" })
    return res
  }
  if (row.purpose === "owner") {
    const t = createOwnerToken(row.email)
    if (!t) return page(`<p>El acceso de marcas no está configurado.</p>`, 503)
    const pool = getPool()
    const hasBrand = (await pool.query(`UPDATE brand_owners SET last_login_at = now() WHERE email = $1 RETURNING 1`, [row.email])).rows.length > 0
    const hasPalenque = (await pool.query(`UPDATE palenque_owners SET last_login_at = now() WHERE email = $1 RETURNING 1`, [row.email])).rows.length > 0
    const res = NextResponse.redirect(`${base}${!hasBrand && hasPalenque ? "/mi-palenque" : "/mi-marca"}`, 303)
    res.cookies.set(OWNER_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: OWNER_SECONDS, path: "/" })
    res.cookies.set(FLAG_COOKIE, "o", { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: OWNER_SECONDS, path: "/" })
    return res
  }
  const m = await getPool().query(
    `INSERT INTO members (email, newsletter_opt_in, source, email_verified_at) VALUES ($1,$2,'magic-link', now())
     ON CONFLICT (email) DO UPDATE SET last_seen_at = now(), email_verified_at = COALESCE(members.email_verified_at, now()),
       newsletter_opt_in = members.newsletter_opt_in OR EXCLUDED.newsletter_opt_in RETURNING id`, [row.email, row.newsletter])
  if (row.newsletter) {
    await getPool().query(`INSERT INTO subscribers (email,name,source,is_active,created_at) VALUES ($1,NULL,'member-optin',true,NOW()) ON CONFLICT (email) DO UPDATE SET is_active = true`, [row.email])
  }
  const t = createMemberToken(Number(m.rows[0].id))
  if (!t) return page(`<p>El acceso de miembros no está configurado.</p>`, 503)
  const res = NextResponse.redirect(`${base}${safeNext(row.next_path) || "/marcas"}`, 303)
  res.cookies.set(MEMBER_COOKIE, t, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: MEMBER_SECONDS, path: "/" })
  res.cookies.set(FLAG_COOKIE, "m", { httpOnly: false, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: MEMBER_SECONDS, path: "/" })
  return res
}
