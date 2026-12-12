"use client"
import { useState } from "react"

interface Finding { field: string; value: string; quote: string; source_url: string; verified: boolean }
interface Pass { at: string; model: string; pages: string[]; findings: Finding[]; missing: string[]; dropped: number }

const LABEL: Record<string, string> = {
  owner_name: "Owner / family", contact_email: "Email", whatsapp: "WhatsApp", instagram_handle: "Instagram", facebook_url: "Facebook",
  linkedin_url: "LinkedIn", website: "Website", location: "Location", products_species: "Products / species", story_hook: "Story hook",
}
const MISSING: Record<string, string> = { owner_name: "owner or family name", contact_point: "a business contact point", location: "location" }
const safeHref = (u: string) => (/^https?:\/\//i.test(u) ? u : null)

export default function EnrichPanel({ leadId, hasUrl, enrichment, onDone }: { leadId: number; hasUrl: boolean; enrichment: { anthropic?: Pass; gemini?: Pass } | null; onDone: () => void }) {
  const [busy, setBusy] = useState<"" | "anthropic" | "gemini">("")
  const [err, setErr] = useState("")
  const [copied, setCopied] = useState("")
  const [url, setUrl] = useState("")
  const a = enrichment?.anthropic, g = enrichment?.gemini
  // Show whichever pass ran most recently, not always Gemini
  const latest = a && g ? (new Date(a.at).getTime() >= new Date(g.at).getTime() ? a : g) : (g || a)
  const latestName = latest && latest === g ? "Gemini" : "Claude"
  const missing = latest?.missing || []

  async function run(provider: "anthropic" | "gemini") {
    setBusy(provider); setErr("")
    try {
      const r = await fetch("/api/admin/research-leads/enrich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId, provider }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) setErr(d?.error || "Enrichment failed")
      onDone()
    } catch { setErr("Could not reach the server") }
    setBusy("")
  }
  async function saveUrlAndRun() {
    const u = url.trim()
    if (!/^https?:\/\/\S+$/i.test(u)) { setErr("Enter a full web address starting with http:// or https://"); return }
    setBusy("anthropic"); setErr("")
    try {
      const pr = await fetch("/api/admin/research-leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId, source_url: u }) })
      if (!pr.ok) { const d = await pr.json().catch(() => ({})); setErr(d?.error || "Could not save the URL"); setBusy(""); return }
      const r = await fetch("/api/admin/research-leads/enrich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId, provider: "anthropic" }) })
      if (!r.ok) { const d = await r.json().catch(() => ({})); setErr(d?.error || "Enrichment failed") }
      onDone()
    } catch { setErr("Could not reach the server") }
    setBusy("")
  }
  function copy(key: string, v: string) {
    navigator.clipboard?.writeText(v).then(() => { setCopied(key); setTimeout(() => setCopied(""), 1200) }).catch(() => {})
  }

  if (!hasUrl) {
    return (
      <div className="mt-4 border-t border-[#1e1e1e] pt-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-stone-500">AI enrichment</span>
          <input value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste a source URL to read (https://…)" className="flex-1 min-w-[12rem] bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1" />
          <button disabled={!!busy || !url.trim()} onClick={saveUrlAndRun} className="border border-[#2a2a2a] text-stone-300 px-3 py-1 hover:border-amber-500 hover:text-amber-500 disabled:opacity-50">
            {busy ? "Reading the site…" : "Save URL & enrich with Claude"}
          </button>
        </div>
        {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
      </div>
    )
  }
  return (
    <div className="mt-4 border-t border-[#1e1e1e] pt-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-stone-500">AI enrichment</span>
        <button disabled={!!busy} onClick={() => run("anthropic")} className="border border-[#2a2a2a] text-stone-300 px-3 py-1 hover:border-amber-500 hover:text-amber-500 disabled:opacity-50">
          {busy === "anthropic" ? "Reading the site…" : a ? "Run Claude again" : "Enrich with Claude"}
        </button>
        {a && (
          <button disabled={!!busy} onClick={() => run("gemini")} className={`px-3 py-1 border disabled:opacity-50 ${missing.length ? "border-amber-600 text-amber-500 hover:bg-amber-600/10" : "border-[#2a2a2a] text-stone-500 hover:text-stone-300"}`}>
            {busy === "gemini" ? "Searching…" : g ? "Search with Gemini again" : "Search deeper with Gemini"}
          </button>
        )}
      </div>
      {err && <p className="mt-2 text-xs text-red-400">{err}</p>}
      {latest && (
        <div className="mt-3 space-y-2">
          {latest.findings.length === 0 && <p className="text-stone-500 text-xs">Nothing could be confirmed on those pages.</p>}
          {latest.findings.map((f, i) => {
            const href = safeHref(f.source_url)
            const key = `${f.field}-${i}`
            return (
              <div key={key} className="text-sm">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-stone-500 text-xs w-32 shrink-0">{LABEL[f.field] || f.field}</span>
                  <button onClick={() => copy(key, f.value)} className="text-stone-200 hover:text-amber-500 text-left break-all">{f.value} <span className="text-stone-600 text-xs">{copied === key ? "copied" : "copy"}</span></button>
                  <span className={`text-xs px-1.5 border ${f.verified ? "border-green-800 text-green-500" : "border-yellow-800 text-yellow-500"}`}>{f.verified ? "quote found on page" : "unverified: open the source"}</span>
                </div>
                <p className="text-stone-500 text-xs mt-0.5 ml-0 sm:ml-32 italic">&ldquo;{f.quote}&rdquo; {href && <a href={href} target="_blank" rel="noopener noreferrer" className="not-italic text-amber-500 hover:underline">source ↗</a>}</p>
              </div>
            )
          })}
          {latest.findings.length > 0 && <a href={`/admin/contacts?from_lead=${leadId}`} className="inline-block text-xs border border-amber-600 text-amber-500 px-3 py-1 hover:bg-amber-600/10">Create contact from these findings →</a>}
          {missing.length > 0 && <p className="text-stone-500 text-xs">Not found yet: {missing.map(m => MISSING[m] || m).join(", ")}.</p>}
          <p className="text-stone-600 text-xs">{latestName} pass ({latest.model}) · {new Date(latest.at).toLocaleString("en-US")} · read {latest.pages.length} page{latest.pages.length === 1 ? "" : "s"}{latest.dropped ? ` · ${latest.dropped} unsupported answer${latest.dropped === 1 ? "" : "s"} discarded` : ""}. Suggestions only; nothing is saved to Contacts or the registry.</p>
        </div>
      )}
    </div>
  )
}
