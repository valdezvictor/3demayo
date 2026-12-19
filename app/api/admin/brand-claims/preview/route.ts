import { NextRequest } from "next/server"
import { promises as fs } from "fs"
import { getPool } from "@/app/lib/db"
import { requireAdmin } from "@/lib/adminAuth"
import { MIME, SAFE_FILE, filePath } from "@/lib/mediaPaths"

export const dynamic = "force-dynamic"
// Admin-only preview of a pending owner photo (not public until approved).
export async function GET(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  const id = Number(req.nextUrl.searchParams.get("id"))
  const r = Number.isInteger(id) ? await getPool().query(`SELECT payload->>'file' AS f FROM brand_edit_requests WHERE id=$1 AND kind='image'`, [id]) : { rows: [] as any[] }
  const f: string | undefined = r.rows[0]?.f
  if (!f || !SAFE_FILE.test(f)) return new Response("Not found", { status: 404 })
  try { return new Response(await fs.readFile(filePath(f)), { headers: { "Content-Type": MIME[f.split(".").pop()!], "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }) }
  catch { return new Response("Not found", { status: 404 }) }
}
