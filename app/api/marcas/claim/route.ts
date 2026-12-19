import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { checkClaim } from "@/lib/claimCheck"

export const dynamic = "force-dynamic"
const hits = new Map<string, number[]>()
function limited(ip: string) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 3_600_000)
  a.push(now); hits.set(ip, a); if (hits.size > 5000) hits.clear()
  return a.length > 5
}
const text = (v: unknown, max: number) => { if (typeof v !== "string") return null; const t = v.trim().slice(0, max); return t === "" ? null : t }

// Public: "this is my brand" request. Nothing is granted; an admin reviews it. The answer never reveals whether a brand has owners.
export async function POST(req: NextRequest) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
  if (limited(ip)) return NextResponse.json({ error: "Demasiados intentos. Intenta más tarde." }, { status: 429 })
  let b: any; try { b = await req.json() } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }) }
  if (typeof b?.website === "string" && b.website.trim()) return NextResponse.json({ ok: true }) // honeypot
  const slug = text(b?.brand_slug, 80), name = text(b?.name, 120), email = (text(b?.email, 254) || "").toLowerCase()
  if (!slug || !name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Escribe tu nombre y un correo válido" }, { status: 400 })
  let proof = text(b?.proof_url, 300); if (proof && !/^https?:\/\/\S+$/i.test(proof)) return NextResponse.json({ error: "El enlace debe empezar con https://" }, { status: 400 })
  const pool = getPool()
  try {
    const br = await pool.query(`SELECT id FROM commercial_brands WHERE brand_slug = $1`, [slug])
    if (!br.rows[0]) return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 })
    const dup = await pool.query(`SELECT 1 FROM brand_claim_requests WHERE brand_id=$1 AND email=$2 AND status='pending'`, [br.rows[0].id, email])
    if (!dup.rows[0]) {
      const palenque = text(b?.palenque_name, 150)
      const chk = await checkClaim(pool, br.rows[0].id, email, palenque)
      await pool.query(
        `INSERT INTO brand_claim_requests (brand_id, name, email, phone, role, palenque_name, proof_url, message, match_level, match_notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [br.rows[0].id, name, email, text(b?.phone, 40), text(b?.role, 80), palenque, proof, text(b?.message, 1000), chk.level, chk.notes])
    }
    return NextResponse.json({ ok: true })
  } catch (e) { console.error("claim request failed", e instanceof Error ? e.message : e); return NextResponse.json({ error: "No se pudo enviar. Intenta de nuevo." }, { status: 500 }) }
}
