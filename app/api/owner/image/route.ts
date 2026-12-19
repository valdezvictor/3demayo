import { NextRequest, NextResponse } from "next/server"
import { promises as fs } from "fs"
import { createHash } from "crypto"
import { getPool } from "@/app/lib/db"
import { currentOwnerEmail } from "@/lib/owner"
import { UPLOAD_DIR, filePath, sniff } from "@/lib/mediaPaths"

export const dynamic = "force-dynamic"
const MAX = 3 * 1024 * 1024
const json = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "Cache-Control": "no-store" } })

// Owner photo for an existing expression. Stored under a name nothing serves yet; it goes public only if an admin approves the request.
export async function POST(req: NextRequest) {
  const email = currentOwnerEmail(); if (!email) return json({ error: "Sign in" }, 401)
  let form: FormData; try { form = await req.formData() } catch { return json({ error: "Could not read the upload" }, 400) }
  const brandId = Number(form.get("brand_id")), exprId = Number(form.get("expression_id"))
  const alt = typeof form.get("alt") === "string" ? String(form.get("alt")).trim().slice(0, 200) : ""
  const file = form.get("file")
  if (form.get("rights") !== "yes") return json({ error: "Confirm that you own this photo or have permission to share it" }, 400)
  if (!Number.isInteger(brandId) || !Number.isInteger(exprId) || !alt) return json({ error: "Brand, bottle and a short description of the photo are required" }, 400)
  if (!(file instanceof File)) return json({ error: "Choose an image" }, 400)
  if (file.size > MAX) return json({ error: "Image is over 3 MB" }, 400)
  const pool = getPool()
  const own = await pool.query(`SELECT 1 FROM brand_owners WHERE brand_id=$1 AND email=$2`, [brandId, email]); if (!own.rows[0]) return json({ error: "Not your brand" }, 403)
  const ex = await pool.query(`SELECT 1 FROM brand_expressions WHERE id=$1 AND brand_id=$2`, [exprId, brandId]); if (!ex.rows[0]) return json({ error: "Bottle not found" }, 404)
  const pend = await pool.query(`SELECT count(*)::int n FROM brand_edit_requests WHERE owner_email=$1 AND status='pending'`, [email]); if (pend.rows[0].n >= 30) return json({ error: "Too many changes waiting for review" }, 429)
  const buf = Buffer.from(await file.arrayBuffer()); const ext = sniff(buf)
  if (!ext) return json({ error: "Only JPG, PNG or WebP images" }, 400)
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    const name = `own-${brandId}-${exprId}-${createHash("sha256").update(buf).digest("hex").slice(0, 12)}.${ext}`
    await fs.writeFile(filePath(name), buf, { mode: 0o644 })
    await pool.query(`UPDATE brand_edit_requests SET status='withdrawn', reviewed_at=now() WHERE brand_id=$1 AND owner_email=$2 AND kind='image' AND status='pending' AND (payload->>'expression_id')::int = $3`, [brandId, email, exprId])
    const r = await pool.query(`INSERT INTO brand_edit_requests (brand_id, owner_email, kind, payload) VALUES ($1,$2,'image',$3) RETURNING id`, [brandId, email, JSON.stringify({ expression_id: exprId, file: name, alt, rights: "Owner confirmed ownership or permission when uploading" })])
    return json({ ok: true, id: r.rows[0].id })
  } catch (e) { console.error("owner image failed", e instanceof Error ? e.message : e); return json({ error: "Could not save the image" }, 500) }
}
