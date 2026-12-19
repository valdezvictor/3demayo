import { NextRequest } from "next/server"
import { revalidatePath } from "next/cache"
import { promises as fs } from "fs"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { filePath } from "@/lib/mediaPaths"
import { palenqueNotes } from "@/lib/claimCheck"

export const dynamic = "force-dynamic"
const refresh = () => { for (const p of ["/marcas", "/en/marcas"]) { try { revalidatePath(p) } catch { /* */ } } for (const p of ["/marcas/[slug]", "/en/marcas/[slug]"]) { try { revalidatePath(p, "page") } catch { /* */ } } }

export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const status = req.nextUrl.searchParams.get("status") === "all" ? null : "pending"
  const rows = await getPool().query(
    `SELECT r.id, r.brand_id, cb.brand_name, cb.brand_slug, r.owner_email, r.kind, r.payload, r.status, r.admin_note, r.created_at,
            cb.description_es AS cur_description_es, cb.description_en AS cur_description_en, cb.website_url AS cur_website_url, cb.facebook_url AS cur_facebook_url, cb.instagram_url AS cur_instagram_url,
            e.name AS cur_expr_name, e.species AS cur_species, e.age_min AS cur_age_min, e.age_max AS cur_age_max, e.abv::float AS cur_abv, e.image_file AS cur_image
       FROM brand_edit_requests r
       JOIN commercial_brands cb ON cb.id = r.brand_id
       LEFT JOIN brand_expressions e ON e.id = NULLIF(r.payload->>'expression_id','')::int
      WHERE ($1::text IS NULL OR r.status = 'pending') ORDER BY r.created_at DESC LIMIT 200`, [status])
  const pal = new Map<number, string[]>()
  for (const r of rows.rows) if (r.kind === "brand" && r.status === "pending" && r.payload?.palenque_name) pal.set(r.id, (await palenqueNotes(getPool(), r.brand_id, r.payload.palenque_name)).notes)
  return adminJson(rows.rows.map(r => ({ palenque_notes: pal.get(r.id) || [], ...r, payload: r.kind === "image" ? { ...r.payload, file: undefined, image_url: `/api/admin/brand-claims/preview?id=${r.id}` } : r.payload })))
}

// action: approve | reject  (id, note?)
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id); if (!Number.isInteger(id)) return adminJson({ error: "id required" }, { status: 400 })
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null
  const c = await getPool().connect()
  try {
    await c.query("BEGIN")
    const q = await c.query(`SELECT * FROM brand_edit_requests WHERE id = $1 AND status = 'pending' FOR UPDATE`, [id])
    const r = q.rows[0]; if (!r) { await c.query("ROLLBACK"); return adminJson({ error: "Request not found or already reviewed" }, { status: 404 }) }
    let removeFile: string | null = null
    if (b.action === "reject") {
      await c.query(`UPDATE brand_edit_requests SET status='rejected', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
      if (r.kind === "image") removeFile = r.payload.file
    } else if (b.action === "approve") {
      const p = r.payload
      if (r.kind === "brand") {
        await c.query(`UPDATE commercial_brands SET description_es=$2, description_en=$3, website_url=$4, facebook_url=$5, instagram_url=$6, updated_at=now() WHERE id=$1`, [r.brand_id, p.description_es, p.description_en, p.website_url, p.facebook_url, p.instagram_url])
      } else if (r.kind === "expression") {
        if (p.expression_id && p.remove) await c.query(`DELETE FROM brand_expressions WHERE id=$1 AND brand_id=$2`, [p.expression_id, r.brand_id])
        else if (p.expression_id) await c.query(`UPDATE brand_expressions SET name=$3, species=$4, age_min=$5, age_max=$6, abv=$7, updated_at=now() WHERE id=$1 AND brand_id=$2`, [p.expression_id, r.brand_id, p.name, p.species?.length ? p.species : null, p.age_min, p.age_max, p.abv])
        else await c.query(`INSERT INTO brand_expressions (brand_id, name, species, age_min, age_max, abv, is_public) VALUES ($1,$2,$3,$4,$5,$6,true)`, [r.brand_id, p.name, p.species?.length ? p.species : null, p.age_min, p.age_max, p.abv])
      } else if (r.kind === "image") {
        const cur = await c.query(`SELECT image_file FROM brand_expressions WHERE id=$1 AND brand_id=$2 FOR UPDATE`, [p.expression_id, r.brand_id])
        if (!cur.rows[0]) { await c.query("ROLLBACK"); return adminJson({ error: "That bottle no longer exists" }, { status: 409 }) }
        await c.query(`UPDATE brand_expressions SET image_file=$3, image_alt=$4, image_permission_by=$5, image_permission_on=$6::date, image_permission_note=$7, updated_at=now() WHERE id=$1 AND brand_id=$2`,
          [p.expression_id, r.brand_id, p.file, p.alt, `${r.owner_email} (brand owner)`, new Date(r.created_at).toISOString().slice(0, 10), `${p.rights}. Request #${r.id}.`])
        if (cur.rows[0].image_file && cur.rows[0].image_file !== p.file) removeFile = cur.rows[0].image_file
      }
      await c.query(`UPDATE brand_edit_requests SET status='approved', admin_note=$2, reviewed_at=now() WHERE id=$1`, [id, note])
      await c.query(`UPDATE brand_contacts SET stage = 'claimed', updated_at = now() WHERE brand_id = $1 AND lower(email) = $2 AND stage IN ('new','invited','replied')`, [r.brand_id, r.owner_email])
    } else { await c.query("ROLLBACK"); return adminJson({ error: "Unknown action" }, { status: 400 }) }
    await c.query("COMMIT")
    if (removeFile) { try { await fs.unlink(filePath(removeFile)) } catch { /* */ } }
    refresh()
    return adminJson({ ok: true })
  } catch (e: any) {
    await c.query("ROLLBACK").catch(() => {})
    console.error("claims review failed", e?.message)
    return adminJson({ error: e?.code === "23505" ? "An expression with that name already exists on this brand" : "Could not apply the change" }, { status: 500 })
  } finally { c.release() }
}
