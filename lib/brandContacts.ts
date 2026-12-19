// Private brand-contact import helpers (server + client safe: no database access here).
export const STAGES = ["new", "invited", "replied", "claimed", "live", "declined", "do_not_contact"] as const
export type Stage = typeof STAGES[number]

const strip = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
const ALIASES: Record<string, string[]> = {
  person_name: ["name", "nombre", "contact", "contacto", "person", "persona", "full name", "owner", "dueno", "maestro", "maestro mezcalero"],
  brand_name: ["brand", "marca", "brand name", "nombre de la marca", "mezcal", "company", "empresa"],
  email: ["email", "e mail", "correo", "correo electronico", "mail"],
  phone: ["phone", "telefono", "whatsapp", "celular", "mobile", "tel"],
  instagram_handle: ["instagram", "ig", "insta"],
  facebook_url: ["facebook", "fb", "facebook url", "profile", "perfil", "link"],
  website_url: ["website", "site", "web", "sitio", "sitio web", "url", "pagina"],
  location: ["location", "ubicacion", "city", "ciudad", "state", "estado", "municipio"],
  notes: ["notes", "notas", "comments", "comentarios"],
  stage: ["stage", "status", "estatus", "etapa"],
}
export function mapHeaders(headers: string[]): Record<number, string> {
  const out: Record<number, string> = {}, used = new Set<string>()
  headers.forEach((h, i) => {
    const k = strip(h)
    for (const [field, names] of Object.entries(ALIASES)) if (!used.has(field) && (names.includes(k) || k === strip(field))) { out[i] = field; used.add(field); break }
  })
  return out
}

export interface ContactRow { person_name: string | null; brand_name: string | null; email: string | null; phone: string | null; instagram_handle: string | null; facebook_url: string | null; website_url: string | null; location: string | null; notes: string | null; stage: Stage | null }
const t = (v: unknown, max: number) => { const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : ""; return s === "" ? null : s }
const httpUrl = (v: unknown) => { let s = t(v, 400); if (!s) return null; if (!/^https?:\/\//i.test(s)) { if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s)) s = "https://" + s; else return null } return /^https?:\/\/\S+$/i.test(s) ? s : null }
export function cleanRow(r: Record<string, unknown>): ContactRow {
  const email = t(r.email, 254)?.toLowerCase() ?? null
  let ig = t(r.instagram_handle, 200)
  if (ig) { ig = ig.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, ""); if (!/^[A-Za-z0-9._]{1,40}$/.test(ig)) ig = null }
  const stageRaw = (t(r.stage, 30) || "").toLowerCase().replace(/\s+/g, "_")
  return {
    person_name: t(r.person_name, 120), brand_name: t(r.brand_name, 120),
    email: email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null,
    phone: t(r.phone, 40), instagram_handle: ig, facebook_url: httpUrl(r.facebook_url), website_url: httpUrl(r.website_url),
    location: t(r.location, 120), notes: t(r.notes, 1000),
    stage: (STAGES as readonly string[]).includes(stageRaw) ? (stageRaw as Stage) : null,
  }
}
function fbKey(u: string): string | null {
  try {
    const x = new URL(u); const host = x.hostname.toLowerCase().replace(/^(www|m|web|mbasic)\./, "")
    const path = x.pathname.replace(/\/+$/, "").toLowerCase()
    if (path === "/profile.php") { const id = x.searchParams.get("id"); return id ? `${host}/profile.php?id=${id}` : null }
    return path && path !== "" ? host + path : null
  } catch { return null }
}
/** Same person twice = same email, else same Facebook address, else same name + brand. Null = nothing to identify the row by. */
export function dedupeKey(r: ContactRow): string | null {
  if (r.email) return "e:" + r.email
  if (r.facebook_url) { const k = fbKey(r.facebook_url); if (k) return "f:" + k }
  if (r.person_name || r.brand_name) return "n:" + strip(r.person_name || "") + "|" + strip(r.brand_name || "")
  return null
}
export const normBrand = strip

/** Small CSV reader: quotes, escaped quotes, commas/semicolons/tabs, CRLF. */
export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0] || ""
  const d = [",", ";", "\t"].map(c => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const rows: string[][] = []; let row: string[] = [], cur = "", q = false
  const src = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (q) { if (c === '"') { if (src[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === d) { row.push(cur); cur = "" }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some(x => x.trim() !== "")) rows.push(row); row = [] }
    else cur += c
  }
  row.push(cur); if (row.some(x => x.trim() !== "")) rows.push(row)
  return rows
}
