import { NextRequest } from "next/server"
import { getPool } from "@/app/lib/db"
import { adminJson, requireAdmin } from "@/lib/adminAuth"
import { extractPage, fetchHtml, pickAboutLinks, PageData } from "@/lib/enrich/fetchPage"
import { modelName, parseJsonObject, Provider, providerProblem, runLlm } from "@/lib/enrich/llm"
import { buildUserPrompt, Finding, missingFields, PageText, SYSTEM_RULES, verifyFindings } from "@/lib/enrich/verify"

export const dynamic = "force-dynamic"
export const maxDuration = 60

// Cost guard: at most 30 enrichment runs per hour per server process.
const runs: number[] = []
function overLimit(): boolean {
  const now = Date.now()
  while (runs.length && now - runs[0] > 3600_000) runs.shift()
  if (runs.length >= 30) return true
  runs.push(now)
  return false
}

const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linkedin\.com|tiktok\.com|x\.com|twitter\.com|wa\.me)$/

async function loadPages(sourceUrl: string): Promise<PageText[]> {
  const main = await fetchHtml(sourceUrl)
  const first: PageData = extractPage(main.html, main.url)
  const pages: PageText[] = [{ url: main.url, text: first.text }]
  const seen = new Set<string>([main.url.split("#")[0]])
  const queue: string[] = []
  // The site's home page usually names the family and links to the story and contact pages.
  let rootUrl = ""
  try { rootUrl = new URL("/", main.url).toString() } catch { /* ignore */ }
  if (rootUrl && !seen.has(rootUrl)) {
    try {
      const r = await fetchHtml(rootUrl)
      const rp = extractPage(r.html, r.url)
      seen.add(r.url.split("#")[0]); seen.add(rootUrl)
      pages.push({ url: r.url, text: rp.text })
      queue.push(...pickAboutLinks(rp, 3))
    } catch { /* optional page */ }
  }
  queue.push(...pickAboutLinks(first, 3))
  let extras = 0
  for (const u of queue) {
    if (extras >= 3 || seen.has(u.split("#")[0])) continue
    seen.add(u.split("#")[0])
    try { const p = await fetchHtml(u); pages.push({ url: p.url, text: extractPage(p.html, p.url).text }); extras++ } catch { /* optional page */ }
  }
  let budget = 70000
  return pages.map(p => { const t = p.text.slice(0, Math.min(25000, Math.max(2000, budget))); budget -= t.length; return { url: p.url, text: t } })
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin()
  if (denied) return denied
  let b: any
  try { b = await req.json() } catch { return adminJson({ error: "Invalid JSON" }, { status: 400 }) }
  const id = Number(b?.id)
  const provider: Provider | null = b?.provider === "anthropic" || b?.provider === "gemini" ? b.provider : null
  if (!Number.isInteger(id) || id < 1) return adminJson({ error: "id is required" }, { status: 400 })
  if (!provider) return adminJson({ error: "provider must be anthropic or gemini" }, { status: 400 })
  const problem = providerProblem(provider)
  if (problem) return adminJson({ error: problem }, { status: 503 })

  const pool = getPool()
  const { rows } = await pool.query("SELECT id, title, note, source_url, enrichment, pasted_text FROM research_leads WHERE id = $1", [id])
  const lead = rows[0]
  if (!lead) return adminJson({ error: "Lead not found" }, { status: 404 })
  const pasted: string = typeof lead.pasted_text === "string" ? lead.pasted_text.trim() : ""
  if (!lead.source_url && !pasted) return adminJson({ error: "Add a source URL to this lead first, or paste text copied from the page" }, { status: 400 })
  let isSocial = false
  try {
    const host = new URL(lead.source_url).hostname.replace(/^www\./, "").toLowerCase()
    isSocial = SOCIAL.test(host)
  } catch { /* an invalid URL is reported by the fetch below */ }
  if (isSocial && !pasted) {
    return adminJson({ error: "Social pages need a login and cannot be read automatically. Paste the page's About text into this lead (Paste text), and it will be read from there." }, { status: 422 })
  }
  if (overLimit()) return adminJson({ error: "Enrichment limit reached for this hour" }, { status: 429 })

  try {
    let pages: PageText[] = []
    if (lead.source_url && !isSocial) {
      try { pages = await loadPages(lead.source_url) } catch (e) { if (!pasted) throw e } // with pasted text, a page that will not load is not fatal
    }
    // Text the admin pasted is read like one more page; quotes are verified against it, and the source link points at the page it came from.
    if (pasted) {
      const base = lead.source_url ? String(lead.source_url).split("#")[0] : "https://3demayo.com/admin/research-leads"
      pages = pages.concat([{ url: isSocial ? base : `${base}#pasted-text`, text: pasted.slice(0, 20000) }])
    }
    const known: Finding[] = provider === "gemini" ? (lead.enrichment?.anthropic?.findings || []).filter((f: Finding) => f.verified) : []
    const missing = provider === "gemini" ? missingFields(known) : undefined
    const answer = await runLlm(provider, SYSTEM_RULES, buildUserPrompt(provider === "gemini" ? pages.map(p => ({ url: p.url, text: p.text.slice(0, 6000) })) : pages, { leadTitle: lead.title, note: lead.note, missing, known, web: provider === "gemini" }))
    const parsed = parseJsonObject(answer)

    if (provider === "gemini") {
      // Web search may cite pages we have not read. Fetch up to 4 of them so their quotes can be checked for real.
      const have = new Set(pages.map(p => p.url))
      const extra = Array.from(new Set<string>((parsed?.findings || []).map((f: any) => String(f?.source_url || "")).filter((u: string) => /^https?:\/\//i.test(u) && !have.has(u)))).slice(0, 4)
      for (const u of extra) {
        try { const p = await fetchHtml(u); pages = pages.concat([{ url: u, text: extractPage(p.html, p.url).text.slice(0, 25000) }]) } catch { /* stays unverified */ }
      }
    }

    const { findings: fresh, dropped } = verifyFindings(parsed?.findings, pages, provider === "gemini")
    const merged = provider === "gemini" ? [...known, ...fresh.filter(f => !known.some(k => k.field === f.field && k.value.toLowerCase() === f.value.toLowerCase()))] : fresh
    const pass = { at: new Date().toISOString(), model: modelName(provider), pages: pages.map(p => p.url), findings: merged, missing: missingFields(merged), dropped }
    await pool.query(
      `UPDATE research_leads SET enrichment = COALESCE(enrichment, '{}'::jsonb) || jsonb_build_object($1::text, $2::jsonb),
              enriched_at = now(), updated_at = now() WHERE id = $3`,
      [provider, JSON.stringify(pass), id]
    )
    return adminJson({ ok: true, provider, ...pass })
  } catch (e: any) {
    console.error("enrich failed", provider, e?.message)
    return adminJson({ error: e?.message || "Enrichment failed" }, { status: 502 })
  }
}
