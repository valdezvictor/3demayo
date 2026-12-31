import { promises as fs } from "fs"
import { getPool } from "@/app/lib/db"
import { MIME, SAFE_FILE, filePath } from "@/lib/mediaPaths"

export const dynamic = "force-dynamic"

// Serves a brand image ONLY while an expression references it with a recorded permission, the expression is public,
// and the brand has at least one public link. Anything else is a plain 404.
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const name = (await params).file
  if (!SAFE_FILE.test(name)) return new Response("Not found", { status: 404 })
  try {
    const ok = await getPool().query(
      `SELECT 1 FROM brand_expressions e
        WHERE e.image_file = $1 AND e.is_public AND e.image_permission_by IS NOT NULL AND e.image_permission_on IS NOT NULL
          AND (EXISTS (SELECT 1 FROM commercial_brands cb WHERE cb.id = e.brand_id AND cb.show_publicly) OR EXISTS (SELECT 1 FROM palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id
                       WHERE l.brand_id = e.brand_id AND l.link_level <> 'lead' AND f.profile_mode <> 'basic' AND f.duplicate_of IS NULL))
        LIMIT 1`, [name])
    if (!ok.rows[0]) return new Response("Not found", { status: 404 })
    const data = await fs.readFile(filePath(name))
    return new Response(data, { headers: { "Content-Type": MIME[name.split(".").pop()!], "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" } })
  } catch { return new Response("Not found", { status: 404 }) }
}
