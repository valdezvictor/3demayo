import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { promises as fs } from "fs"
import { createHash } from "crypto"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { UPLOAD_DIR, filePath, sniff } from "@/lib/mediaPaths"

export const dynamic = "force-dynamic"
const MAX = 3 * 1024 * 1024

const t = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null)

// POST multipart: expression_id, file, permission_by, permission_on (YYYY-MM-DD), permission_note?, alt
// The image is refused unless who/when/alt are given. The browser shrinks the picture first (that also strips camera data).
export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let form: FormData
  try { form = await req.formData() } catch { return adminJson({ error: "Could not read the upload (file too large?)" }, { status: 400 }) }
  const id = Number(form.get("expression_id"))
  const file = form.get("file")
  const by = t(form.get("permission_by"), 200), on = t(form.get("permission_on"), 10), note = t(form.get("permission_note"), 500), alt = t(form.get("alt"), 200)
  if (!Number.isInteger(id)) return adminJson({ error: "expression_id required" }, { status: 400 })
  if (!(file instanceof File)) return adminJson({ error: "Choose an image" }, { status: 400 })
  if (!by || !on || !alt) return adminJson({ error: "Who gave permission, the date, and a short description of the photo are required" }, { status: 400 })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || Number.isNaN(Date.parse(on))) return adminJson({ error: "Permission date must look like 2026-12-16" }, { status: 400 })
  if (file.size > MAX) return adminJson({ error: "Image is over 3 MB" }, { status: 400 })
  const buf = Buffer.from(await file.arrayBuffer())
  const ext = sniff(buf)
  if (!ext) return adminJson({ error: "Only JPG, PNG or WebP images" }, { status: 400 })
  try {
    const cur = await getPool().query(`SELECT image_file FROM brand_expressions WHERE id = $1`, [id])
    if (!cur.rows[0]) return adminJson({ error: "Expression not found" }, { status: 404 })
    await fs.mkdir(UPLOAD_DIR, { recursive: true })
    const name = `${id}-${createHash("sha256").update(buf).digest("hex").slice(0, 12)}.${ext}`
    await fs.writeFile(filePath(name), buf, { mode: 0o644 })
    await getPool().query(
      `UPDATE brand_expressions SET image_file = $1, image_alt = $2, image_permission_by = $3, image_permission_on = $4, image_permission_note = $5, updated_at = now() WHERE id = $6`,
      [name, alt, by, on, note, id])
    const old = cur.rows[0].image_file
    if (old && old !== name) { try { await fs.unlink(filePath(old)) } catch { /* ignore */ } }
    for (const p of ["/marcas", "/en/marcas"]) { try { revalidatePath(p) } catch { /* ignore */ } }
    for (const p of ["/marcas/[slug]", "/en/marcas/[slug]"]) { try { revalidatePath(p, "page") } catch { /* ignore */ } }
    return adminJson({ ok: true, image_file: name })
  } catch (e) {
    console.error("expression image failed", e)
    return adminJson({ error: "Could not save the image (is the uploads folder there? run rollout_expressions.sh)" }, { status: 500 })
  }
}
