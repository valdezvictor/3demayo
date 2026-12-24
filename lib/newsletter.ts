// Newsletter: turning the admin's plain text into a safe email, and the one-click unsubscribe token.
import { createHmac, timingSafeEqual } from "crypto"
import { siteUrl } from "@/lib/loginLinks"

function key(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET
  return s && s.length >= 32 ? createHmac("sha256", s).update("newsletter-unsub").digest("hex") : null
}
export function newsletterToken(email: string): string | null {
  const k = key(); if (!k) return null
  const p = Buffer.from(email.toLowerCase()).toString("base64url")
  return `${p}.${createHmac("sha256", k).update(p).digest("base64url")}`
}
export function newsletterEmail(token: string): string | null {
  const k = key(); if (!k || typeof token !== "string") return null
  const [p, sig] = token.split("."); if (!p || !sig || !/^[A-Za-z0-9_-]{1,400}$/.test(p)) return null
  const exp = Buffer.from(createHmac("sha256", k).update(p).digest("base64url")), got = Buffer.from(sig)
  if (exp.length !== got.length || !timingSafeEqual(exp, got)) return null
  const email = Buffer.from(p, "base64url").toString()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string))
const TRAIL = /[.,;:!?)\]]+$/

// Inline: [text](https://…), bare https://… links and **bold**. Everything else is escaped text; only http(s) links are allowed.
function inline(line: string): string {
  const re = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"]+)/g
  let out = "", last = 0, m: RegExpExecArray | null
  const plain = (t: string) => esc(t).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
  while ((m = re.exec(line))) {
    out += plain(line.slice(last, m.index))
    if (m[2]) out += `<a href="${esc(m[2])}" style="color:#8a4b12">${plain(m[1])}</a>`
    else { const trail = (m[3].match(TRAIL) || [""])[0]; const u = m[3].slice(0, m[3].length - trail.length); out += `<a href="${esc(u)}" style="color:#8a4b12">${esc(u)}</a>${esc(trail)}` }
    last = re.lastIndex
  }
  return out + plain(line.slice(last))
}

export function bodyToHtml(body: string): string {
  return body.replace(/\r\n?/g, "\n").trim().split(/\n{2,}/).map(block => {
    const lines = block.split("\n")
    if (/^#\s+/.test(block) && lines.length === 1) return `<h2 style="font-family:Georgia,serif;font-weight:400;font-size:1.3rem;margin:1.4rem 0 .4rem">${inline(block.replace(/^#\s+/, ""))}</h2>`
    if (lines.every(l => /^-\s+/.test(l))) return `<ul style="padding-left:1.2rem;margin:.6rem 0">${lines.map(l => `<li style="margin:.2rem 0">${inline(l.replace(/^-\s+/, ""))}</li>`).join("")}</ul>`
    return `<p style="margin:.7rem 0;line-height:1.6">${lines.map(inline).join("<br>")}</p>`
  }).join("\n")
}
export function bodyToText(body: string): string {
  return body.replace(/\r\n?/g, "\n").trim().replace(/^#\s+/gm, "").replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1 ($2)").replace(/\*\*([^*\n]+)\*\*/g, "$1")
}

export const REPLY_TO = "hola@3demayo.com"
export interface Built { html: string; text: string; unsubUrl: string; oneClickUrl: string }
// One finished message for one address. Footer: who we are, why they get it, address, and the unsubscribe link.
export function buildNewsletter(body: string, email: string, postal: string, test = false): Built | null {
  const tok = newsletterToken(email); if (!tok) return null
  const unsubUrl = `${siteUrl()}/boletin/baja?t=${encodeURIComponent(tok)}`
  const oneClickUrl = `${siteUrl()}/api/boletin/baja?t=${encodeURIComponent(tok)}` // mail apps POST here
  const why = "Recibes este correo porque te suscribiste a las novedades de 3deMayo (3demayo.com)."
  const html = `<div style="max-width:36rem;margin:0 auto;font-family:Georgia,serif;color:#2a2118">${test ? `<p style="background:#fff3cd;padding:.5rem;font-family:sans-serif;font-size:.8rem">PRUEBA: no se envió a la lista.</p>` : ""}${bodyToHtml(body)}
<hr style="border:0;border-top:1px solid #e3d9c8;margin:2rem 0 1rem"><p style="font-family:sans-serif;font-size:.78rem;color:#6b5d4d;line-height:1.5">${esc(why)}<br>3deMayo · ${esc(postal)}<br><a href="${esc(unsubUrl)}" style="color:#6b5d4d">Darme de baja</a> · Responde a este correo si quieres escribirnos.</p></div>`
  const text = `${bodyToText(body)}\n\n--\n${why}\n3deMayo · ${postal}\nDarme de baja: ${unsubUrl}\n`
  return { html, text, unsubUrl, oneClickUrl }
}
