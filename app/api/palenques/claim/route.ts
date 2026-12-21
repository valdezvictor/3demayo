import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { N } from "@/lib/brandsPublic"

export const dynamic = "force-dynamic"
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 3_600_000)
  a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear()
  return a.length > 5
}
const text = (v: unknown, max: number) => { if (typeof v !== "string") return null; const t = v.trim().slice(0, max); return t === "" ? null : t }
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n").trim()

// Public: "this is my palenque" request. Grants nothing; an admin reviews it.
export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
  if (limited(ip)) return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  let b: any; try { b = await req.json() } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }) }
  if (typeof b?.website === "string" && b.website.trim()) return NextResponse.json({ ok: true })
  const slug = text(b?.slug, 120), name = text(b?.name, 120), email = (text(b?.email, 254) || "").toLowerCase()
  if (!slug || !name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Escribe tu nombre y un correo válido" }, { status: 400 })
  const proof = text(b?.proof_url, 300); if (proof && !/^https?:\/\/\S+$/i.test(proof)) return NextResponse.json({ error: "El enlace debe empezar con https://" }, { status: 400 })
  const pool = getPool()
  try {
    const f = (await pool.query(`SELECT id FROM facilities WHERE slug = $1 AND duplicate_of IS NULL`, [slug])).rows[0]
    if (!f) return NextResponse.json({ error: "Palenque no encontrado" }, { status: 404 })
    if (!(await pool.query(`SELECT 1 FROM palenque_claim_requests WHERE facility_id=$1 AND email=$2 AND status='pending'`, [f.id, email])).rows[0]) {
      const notes: string[] = []; let strong = false, some = false
      const known = await pool.query(`SELECT 1 FROM facility_contacts WHERE facility_id=$1 AND lower(contact_email)=$2 LIMIT 1`, [f.id, email])
      if (known.rows[0]) { notes.push("Email matches a contact we already have for this palenque."); strong = true }
      const brands = text(b?.brand_names, 300)
      if (brands) {
        const linked = (await pool.query(`SELECT cb.brand_name FROM palenque_brand_links l JOIN commercial_brands cb ON cb.id=l.brand_id WHERE l.palenque_id=$1`, [f.id])).rows.map((r: any) => r.brand_name as string)
        const said = brands.split(/[;,\n]/).map(x => norm(x)).filter(Boolean)
        const hit = linked.filter(n => said.some(x => norm(n).includes(x) || x.includes(norm(n))))
        if (hit.length) { notes.push(`Brands they named that this palenque already lists: ${hit.join(", ")}.`); strong = true }
        else if (linked.length) { notes.push(`None of the brands they named are listed here yet. It lists: ${linked.slice(0, 6).join(", ")}.`); some = true }
        else notes.push("This palenque has no brands listed yet, so the brands they named cannot be compared.")
      }
      await pool.query(`INSERT INTO palenque_claim_requests (facility_id, name, email, phone, role, brand_names, proof_url, message, match_level, match_notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [f.id, name, email, text(b?.phone, 40), text(b?.role, 80), brands, proof, text(b?.message, 1000), strong ? "high" : some ? "medium" : "low", notes])
    }
    return NextResponse.json({ ok: true })
  } catch (e) { console.error("palenque claim failed", e instanceof Error ? e.message : e); return NextResponse.json({ error: "No se pudo enviar. Intenta de nuevo." }, { status: 500 }) }
}
