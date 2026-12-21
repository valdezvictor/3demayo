import { NextRequest, NextResponse } from "next/server"
import { getPool } from "@/app/lib/db"
import { unsubContactId } from "@/lib/invite"

export const dynamic = "force-dynamic"
// POST { t }: opt out. Adds the address to the suppression list and stops every contact with that address.
export async function POST(req: NextRequest) {
  let b: any; try { b = await req.json() } catch { return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 }) }
  const id = typeof b?.t === "string" ? unsubContactId(b.t) : null
  if (!id) return NextResponse.json({ error: "Enlace inválido" }, { status: 400 })
  const pool = getPool()
  const r = await pool.query(`SELECT lower(email) AS email FROM brand_contacts WHERE id = $1`, [id])
  const email = r.rows[0]?.email
  if (email) {
    await pool.query(`INSERT INTO email_suppressions (email, reason) VALUES ($1, 'opt_out') ON CONFLICT DO NOTHING`, [email])
    await pool.query(`UPDATE brand_contacts SET stage = 'do_not_contact', updated_at = now() WHERE lower(email) = $1`, [email])
  }
  return NextResponse.json({ ok: true })
}
