// One-time sign-in links. The emailed token is random; only its hash is stored. Link host comes from SITE_URL, never from request headers.
import { createHash, randomBytes } from "crypto"
import { getPool } from "@/app/lib/db"
import { sendMail } from "@/lib/email"

export const LINK_MINUTES = 15
const hash = (t: string) => createHash("sha256").update(t).digest("hex")
export const siteUrl = () => (process.env.SITE_URL || "https://3demayo.com").replace(/\/+$/, "")

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean)
}
export function safeNext(n: unknown): string | null {
  return typeof n === "string" && /^\/[A-Za-z0-9/_\-.?=&%]*$/.test(n) && !n.startsWith("//") && n.length < 200 ? n : null
}

/** Creates a token and emails the link. Max 3 links per address per 15 minutes (silently stops after that). */
export async function sendLoginLink(email: string, purpose: "member" | "admin" | "owner", opts: { newsletter?: boolean; next?: string | null } = {}) {
  const pool = getPool()
  const recent = await pool.query(`SELECT count(*)::int n FROM login_tokens WHERE email=$1 AND created_at > now() - interval '15 minutes'`, [email])
  if (recent.rows[0].n >= 3) return
  const token = randomBytes(32).toString("base64url")
  await pool.query(
    `INSERT INTO login_tokens (token_hash,email,purpose,newsletter,next_path,expires_at) VALUES ($1,$2,$3,$4,$5, now() + ($6 || ' minutes')::interval)`,
    [hash(token), email, purpose, opts.newsletter === true, opts.next || null, String(LINK_MINUTES)])
  const link = `${siteUrl()}/auth/verify?token=${token}`
  const who = purpose === "admin" ? "el panel de administración de 3deMayo" : purpose === "owner" ? "tu página de marca en 3deMayo" : "3deMayo"
  await sendMail(email, purpose === "admin" ? "Tu enlace de acceso al panel de 3deMayo" : purpose === "owner" ? "Tu enlace para administrar tu marca en 3deMayo" : "Tu enlace de acceso a 3deMayo",
    `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:32px 20px">
<h2 style="color:#1a1a1a;font-weight:400">Tu enlace de acceso</h2>
<p style="color:#444;font-size:16px;line-height:1.6">Entra a ${who}. El enlace funciona una sola vez y vence en ${LINK_MINUTES} minutos.</p>
<a href="${link}" style="display:inline-block;background:#1a1a1a;color:#fff;padding:14px 28px;border-radius:4px;text-decoration:none;font-size:16px;margin:18px 0">Entrar</a>
<p style="color:#888;font-size:13px">Si no lo pediste, ignora este correo. Your sign-in link works once and expires in ${LINK_MINUTES} minutes.</p></div>`,
    `Entra a ${who} (un solo uso, vence en ${LINK_MINUTES} min): ${link}`)
}

/** Atomically marks the token used and returns it. Null when unknown, expired or already used. */
export async function consumeToken(token: string) {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return null
  const r = await getPool().query(
    `UPDATE login_tokens SET used_at = now() WHERE token_hash=$1 AND used_at IS NULL AND expires_at > now()
     RETURNING email, purpose, newsletter, next_path`, [hash(token)])
  return (r.rows[0] ?? null) as { email: string; purpose: "member" | "admin" | "owner"; newsletter: boolean; next_path: string | null } | null
}
export async function tokenLooksValid(token: string): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(token)) return false
  const r = await getPool().query(`SELECT 1 FROM login_tokens WHERE token_hash=$1 AND used_at IS NULL AND expires_at > now()`, [hash(token)])
  return r.rows.length > 0
}
