import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { assertPublicUrl } from "@/lib/enrich/fetchPage"
import { modelName, parseJsonObject, providerProblem, runLlm } from "@/lib/enrich/llm"
import { BRAND_SYSTEM, brandPrompt, loadBrandPages, verifyBrand } from "@/lib/enrich/brandSite"
import { N } from "@/lib/brandsPublic"

export const dynamic = "force-dynamic"
export const maxDuration = 60

const runs: number[] = []
function overLimit() { const now = Date.now(); while (runs.length && now - runs[0] > 3600_000) runs.shift(); if (runs.length >= 30) return true; runs.push(now); return false }
const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linkedin\.com|tiktok\.com|x\.com|twitter\.com)$/i

// Reads a brand's own website and returns a PROPOSAL. Nothing is saved: the admin reviews it, then the existing brand actions save it.
export async function POST(req: NextRequest) {
  const denied = requireAdmin(); if (denied) return denied
  let b: any; try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const raw = typeof b?.url === "string" ? b.url.trim() : ""
  const problem = providerProblem("anthropic"); if (problem) return adminJson({ error: problem }, { status: 503 })
  let u: URL
  try { u = await assertPublicUrl(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) } catch (e: any) { return adminJson({ error: e?.message || "Not a valid URL" }, { status: 400 }) }
  if (SOCIAL.test(u.hostname.replace(/^www\./, ""))) return adminJson({ error: "Social pages need a login and cannot be read. Use the brand's own website." }, { status: 422 })
  if (overLimit()) return adminJson({ error: "Enrichment limit reached for this hour" }, { status: 429 })
  try {
    const pages = await loadBrandPages(u.toString())
    const answer = await runLlm("anthropic", BRAND_SYSTEM, brandPrompt(pages, u.toString()))
    const proposal = verifyBrand(parseJsonObject(answer), pages)
    const pool = getPool()
    const existing = proposal.brand ? (await pool.query(`SELECT id, brand_name, brand_slug FROM commercial_brands WHERE ${N("brand_name")} = ${N("$1::text")} LIMIT 1`, [proposal.brand.name])).rows[0] || null : null
    const candidates = proposal.palenque
      ? (await pool.query(`SELECT id, name, municipality, state FROM facilities WHERE duplicate_of IS NULL AND (${N("name")} LIKE '%' || ${N("$1::text")} || '%' OR ${N("$1::text")} LIKE '%' || ${N("name")} || '%') AND length(${N("name")}) > 3 ORDER BY name LIMIT 8`, [proposal.palenque.name])).rows
      : []
    return adminJson({ ok: true, model: modelName("anthropic"), site: u.origin, pages: pages.map(p => p.url), existing_brand: existing, candidates, ...proposal })
  } catch (e: any) {
    console.error("brand from-url failed", e?.message)
    return adminJson({ error: e?.message || "Could not read that site" }, { status: 502 })
  }
}
