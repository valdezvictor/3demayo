// Brand-owner invite email: building the message, the opt-out token, and the rules for who may be emailed.
import { createHmac, timingSafeEqual } from "crypto"
import type { Pool } from "pg"
import { siteUrl } from "@/lib/loginLinks"

function key(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET
  return s && s.length >= 32 ? createHmac("sha256", s).update("unsubscribe").digest("hex") : null
}
export function unsubToken(contactId: number): string | null {
  const k = key(); if (!k) return null
  const p = String(contactId)
  return `${p}.${createHmac("sha256", k).update(p).digest("base64url")}`
}
export function unsubContactId(token: string): number | null {
  const k = key(); if (!k) return null
  const [p, sig] = token.split("."); if (!p || !sig || !/^\d{1,12}$/.test(p)) return null
  const exp = Buffer.from(createHmac("sha256", k).update(p).digest("base64url")), got = Buffer.from(sig)
  return exp.length === got.length && timingSafeEqual(exp, got) ? Number(p) : null
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string))
export const REPLY_TO = "hola@3demayo.com"
export const MIN_DAYS_BETWEEN = 30
export const DAILY_CAP = 40

export type Met = "facebook" | "instagram" | "none"
const MET_LINE: Record<Met, string> = { facebook: " Nos conocemos por Facebook.", instagram: " Nos conocemos por Instagram.", none: "" }
export const SENDER = "Victor"

export function buildInvite(c: { id: number; person_name: string | null; brand_name: string; brand_slug: string; page_public: boolean; met?: Met }) {
  const base = siteUrl(), addr = process.env.INVITE_POSTAL_ADDRESS || ""
  const tok = unsubToken(c.id)
  const claim = `${base}/reclamar-marca?marca=${encodeURIComponent(c.brand_slug)}`
  const stop = `${base}/baja?t=${encodeURIComponent(tok || "")}`
  const hi = `${c.person_name ? `Hola ${c.person_name.split(/\s+/)[0]}` : "Hola"}, soy ${SENDER} de 3deMayo.${MET_LINE[c.met || "none"]}`
  const lead = c.page_public
    ? `3deMayo (3demayo.com) es un registro independiente de palenques, maestros mezcaleros y marcas de mezcal. Hay una página de ${c.brand_name} en nuestro registro.`
    : `3deMayo (3demayo.com) es un registro independiente de palenques, maestros mezcaleros y marcas de mezcal. Estamos preparando una página para ${c.brand_name}.`
  const body = `${lead} Si eres dueño o parte del equipo de la marca, puedes reclamarla de forma gratuita: corregir los datos, agregar tus expresiones y subir tus propias fotos. Revisamos cada solicitud y nada se publica sin aprobación.`
  const ask = "Reclamar mi marca"
  const foot = `Recibes este correo porque tu marca o tu contacto aparece en nuestra red de mezcal. Si no quieres más mensajes nuestros, usa este enlace y no volveremos a escribirte: ${stop}`
  const subject = `${c.brand_name} en 3deMayo: reclama tu página`
  const text = `${hi}\n\n${body}\n\n${ask}: ${claim}\n\nSi tienes preguntas, responde a este correo.\n\n3deMayo\n${addr}\n\n${foot}\n`
  const html = `<p>${esc(hi)}</p><p>${esc(body)}</p><p><a href="${claim}">${ask}</a></p><p>Si tienes preguntas, responde a este correo.</p><p>3deMayo<br>${esc(addr)}</p><p style="font-size:12px;color:#666">Recibes este correo porque tu marca o tu contacto aparece en nuestra red de mezcal. <a href="${stop}">No quiero más mensajes</a>: no volveremos a escribirte.</p>`
  return { subject, text, html }
}

// Why this contact may NOT be emailed right now (null = fine).
export async function inviteBlocker(pool: Pool, c: { email: string | null; brand_id: number | null; stage: string; last_contacted_at: string | null }): Promise<string | null> {
  if (!c.email) return "This contact has no email address."
  if (!c.brand_id) return "Link this contact to a brand first (so the email can point to the right page)."
  if (["do_not_contact", "declined"].includes(c.stage)) return `Stage is “${c.stage}”. Not emailing.`
  if (["claimed", "live"].includes(c.stage)) return `Already “${c.stage}”.`
  if ((await pool.query(`SELECT 1 FROM email_suppressions WHERE email = $1`, [c.email.toLowerCase()])).rows[0]) return "This address opted out. Never email it."
  if (c.last_contacted_at && Date.now() - new Date(c.last_contacted_at).getTime() < MIN_DAYS_BETWEEN * 86_400_000) return `Contacted in the last ${MIN_DAYS_BETWEEN} days.`
  if (!process.env.INVITE_POSTAL_ADDRESS) return "Set INVITE_POSTAL_ADDRESS on the server first (a real mailing address is required in the email footer)."
  if (!process.env.MAIL_FROM) return "Email sending is not configured."
  const today = await pool.query(`SELECT count(*)::int n FROM brand_contacts WHERE stage = 'invited' AND last_contacted_at > now() - interval '24 hours'`)
  if (today.rows[0].n >= DAILY_CAP) return `Daily limit of ${DAILY_CAP} invites reached. Try tomorrow.`
  return null
}
