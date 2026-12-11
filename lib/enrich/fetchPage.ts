// Safe page fetching for lead enrichment (admin-only, but still guarded against SSRF).
import dns from "dns"
import net from "net"

const UA = "3deMayoBot/1.0 (+https://3demayo.com; registry research)"

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number)
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  if (net.isIPv6(ip)) {
    const x = ip.toLowerCase()
    if (x === "::1" || x === "::" || x.startsWith("::ffff:")) return true
    return /^(fc|fd|fe[89ab])/.test(x)
  }
  return true
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL
  try { u = new URL(raw) } catch { throw new Error("Not a valid URL") }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http(s) URLs are allowed")
  if (u.username || u.password) throw new Error("URLs with credentials are not allowed")
  if (u.port && u.port !== "80" && u.port !== "443") throw new Error("Only standard ports are allowed")
  const host = u.hostname.replace(/^\[|\]$/g, "")
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) throw new Error("That host is not allowed")
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error("That address is not allowed")
    return u
  }
  let addrs: { address: string }[]
  try { addrs = await dns.promises.lookup(host, { all: true }) } catch { throw new Error("Could not resolve that host") }
  if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) throw new Error("That host is not allowed")
  return u
}

async function readLimited(res: Response, limit: number): Promise<string> {
  const reader = res.body?.getReader()
  if (!reader) return (await res.text()).slice(0, limit)
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.length
    chunks.push(value)
    if (total >= limit) { await reader.cancel().catch(() => {}); break }
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks))
}

export async function fetchHtml(raw: string, maxHops = 3): Promise<{ url: string; html: string }> {
  let cur = raw
  for (let hop = 0; hop <= maxHops; hop++) {
    const u = await assertPublicUrl(cur)
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), 10000)
    try {
      const res = await fetch(u.toString(), {
        redirect: "manual", signal: ctl.signal,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml", "Accept-Language": "es,en;q=0.8" },
      })
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location")
        if (!loc) throw new Error("Redirect without a location")
        cur = new URL(loc, u).toString()
        continue
      }
      if (!res.ok) throw new Error(`The site answered HTTP ${res.status}`)
      const ct = res.headers.get("content-type") || ""
      if (!/text\/html|application\/xhtml|text\/plain/i.test(ct)) throw new Error("That URL is not a web page")
      return { url: u.toString(), html: await readLimited(res, 1_500_000) }
    } catch (e: any) {
      if (e?.name === "AbortError") throw new Error("The site took too long to answer")
      throw e
    } finally { clearTimeout(timer) }
  }
  throw new Error("Too many redirects")
}

const ENT: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü", iexcl: "¡", iquest: "¿", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
  ndash: "–", mdash: "—", hellip: "…", copy: "©",
}
function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Math.min(parseInt(d, 10), 0x10ffff)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? ENT[n.toLowerCase()] ?? m)
}

export interface PageData {
  url: string
  text: string                    // visible text plus a "links found" section
  internal: { url: string; label: string }[]
}

const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linkedin\.com|wa\.me|whatsapp\.com)$/i

export function extractPage(html: string, baseUrl: string): PageData {
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
  const mail = new Set<string>(), tel = new Set<string>(), social = new Set<string>()
  const internal: { url: string; label: string }[] = []
  let base: URL
  try { base = new URL(baseUrl) } catch { base = new URL("https://invalid.example/") }
  const re = /<a\b[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(cleaned))) {
    const href = decodeEntities((m[1] ?? m[2] ?? "").trim())
    const label = decodeEntities(m[3].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 80)
    if (/^mailto:/i.test(href)) { mail.add(decodeURIComponent(href.slice(7).split("?")[0]).trim()); continue }
    if (/^tel:/i.test(href)) { tel.add(href.slice(4).trim()); continue }
    let u: URL
    try { u = new URL(href, base) } catch { continue }
    if (u.protocol !== "http:" && u.protocol !== "https:") continue
    if (SOCIAL.test(u.hostname)) { social.add(u.toString().split("#")[0]); continue }
    internal.push({ url: u.toString().split("#")[0], label })
  }
  let text = decodeEntities(cleaned.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 20000)
  const extra: string[] = []
  mail.forEach(x => extra.push(`mailto: ${x}`))
  tel.forEach(x => extra.push(`tel: ${x}`))
  social.forEach(x => extra.push(`social link: ${x}`))
  if (extra.length) text += "\n[LINKS FOUND ON PAGE]\n" + extra.join("\n")
  return { url: baseUrl, text, internal }
}

const ABOUT = /(historia|nosotros|quienes|quiénes|familia|about|story|our-story|equipo|team|contact|contacto)/i
const stripWww = (h: string) => h.replace(/^www\./i, "").toLowerCase()

export function pickAboutLinks(page: PageData, max = 3): string[] {
  let host = ""
  try { host = stripWww(new URL(page.url).hostname) } catch { return [] }
  const seen = new Set<string>([page.url.split("#")[0]])
  const out: string[] = []
  for (const l of page.internal) {
    let u: URL
    try { u = new URL(l.url) } catch { continue }
    if (stripWww(u.hostname) !== host) continue
    if (!ABOUT.test(u.pathname) && !ABOUT.test(l.label)) continue
    const key = u.toString()
    if (seen.has(key)) continue
    seen.add(key); out.push(key)
    if (out.length >= max) break
  }
  return out
}
