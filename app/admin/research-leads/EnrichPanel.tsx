"use client"
import { useState } from "react"
import { ARRAY_FIELDS, isMethodField, methodSupported, VOCAB } from "@/lib/enrich/methods"

interface Finding { field: string; value: string; quote: string; source_url: string; verified: boolean }
interface Pass { at: string; model: string; pages: string[]; findings: Finding[]; missing: string[]; dropped: number }

const LABEL: Record<string, string> = {
  owner_name: "Owner / family", contact_email: "Email", whatsapp: "WhatsApp", instagram_handle: "Instagram", facebook_url: "Facebook",
  linkedin_url: "LinkedIn", website: "Website", location: "Location", products_species: "Products / species", story_hook: "Story hook",
  crushing_method: "Crushing", fermentation_vessel: "Fermentation", distillation_apparatus: "Still", distillation_vessel: "Still material",
  pit_fuel: "Oven fuel", agave_species: "Agave species",
}
const MISSING: Record<string, string> = { owner_name: "owner or family name", contact_point: "a business contact point", location: "location" }
const safeHref = (u: string) => (/^https?:\/\//i.test(u) ? u : null)

export default function EnrichPanel({ leadId, hasUrl, facilityName, pastedText, enrichment, onDone }: { leadId: number; hasUrl: boolean; facilityName: string | null; pastedText: string | null; enrichment: { anthropic?: Pass; gemini?: Pass } | null; onDone: () => void }) {
  const [busy, setBusy] = useState<"" | "anthropic" | "gemini">("")
  const [err, setErr] = useState("")
  const [copied, setCopied] = useState("")
  const [url, setUrl] = useState("")
  const [applied, setApplied] = useState<Record<string, string>>({})
  const [pasteOpen, setPasteOpen] = useState(false)
  const [paste, setPaste] = useState(pastedText || "")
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
  async function apply(key: string, f: Finding) {
    setErr("")
    let overwrite = false
    for (;;) {
      const r = await fetch("/api/admin/research-leads/apply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lead_id: leadId, field: f.field, value: f.value, overwrite }) })
      const d = await r.json().catch(() => ({}))
      if (r.status === 409 && !overwrite) {
        if (!window.confirm(`${facilityName} already has “${d?.current}” for ${LABEL[f.field]}. Replace it with “${f.value}”? The old value is written to this lead's result note.`)) return
        overwrite = true; continue
      }
      if (!r.ok) { setErr(d?.error || "Could not apply"); return }
      setApplied(a => ({ ...a, [key]: d.changed ? "applied" : "already set" })); onDone(); return
    }
  }
  async function savePasteAndRun() {
    const t = paste.trim()
    setBusy("anthropic"); setErr("")
    try {
      const pr = await fetch("/api/admin/research-leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId, pasted_text: t }) })
      if (!pr.ok) { const d = await pr.json().catch(() => ({})); setErr(d?.error || "Could not save the text"); setBusy(""); return }
      if (t) {
        const r = await fetch("/api/admin/research-leads/enrich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: leadId, provider: "anthropic" }) })
        if (!r.ok) { const d = await r.json().catch(() => ({})); setErr(d?.error || "Enrichment failed") }
      }
      setPasteOpen(false); onDone()
    } catch { setErr("Could not reach the server") }
    setBusy("")
  }
  const pastePanel = (
    <div className="mt-2 text-xs">
      <button onClick={() => setPasteOpen(o => !o)} className="text-stone-500 hover:text-amber-500">{pasteOpen ? "Hide paste box" : pastedText ? "Edit pasted text" : "Paste text instead (e.g. a Facebook About section)"}</button>
      {pasteOpen && (
        <div className="mt-2 space-y-2">
          <textarea value={paste} onChange={e => setPaste(e.target.value)} rows={7} placeholder="Copy the About / contact section of the page and paste it here. Only text the business published about itself." className="w-full bg-[#111] border border-[#2a2a2a] text-stone-300 px-3 py-2 text-sm" />
          <p className="text-stone-600">Up to 20,000 characters. Stays private in the admin. The AI may only report what this text says, with the exact sentence; the source link points to the page&rsquo;s own URL (set it with Edit lead). Clear the box and save to remove it.</p>
          <button disabled={!!busy} onClick={savePasteAndRun} className="border border-[#2a2a2a] text-stone-300 px-3 py-1 hover:border-amber-500 hover:text-amber-500 disabled:opacity-50">{busy ? "Reading…" : paste.trim() ? "Save text & enrich with Claude" : "Save (clears the text)"}</button>
        </div>
      )}
    </div>
  )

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
        {pastePanel}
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
      {pastePanel}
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
                  {isMethodField(f.field) && f.verified && (() => {
                    const inVocab = f.field === "agave_species" || (VOCAB as any)[f.field]?.includes(f.value)
                    const ok = inVocab && methodSupported(f.field, f.value, f.quote) !== false
                    if (!ok) return <span className="text-xs text-stone-500" title="Not one of the registry terms, so it cannot be applied. Add the term to the vocabulary first.">not in vocabulary</span>
                    if (!facilityName) return <span className="text-xs text-stone-500">link a listing to apply</span>
                    if (applied[key]) return <span className="text-xs text-purple-400">{applied[key]}</span>
                    return <button onClick={() => apply(key, f)} className="text-xs border border-purple-700 text-purple-400 px-2 py-0.5 hover:bg-purple-900/20" title={ARRAY_FIELDS.includes(f.field as any) ? "Adds this to the listing's list" : "Sets this on the listing"}>Apply to {facilityName}</button>
                  })()}
                </div>
                <p className="text-stone-500 text-xs mt-0.5 ml-0 sm:ml-32 italic">&ldquo;{f.quote}&rdquo; {href && <a href={href} target="_blank" rel="noopener noreferrer" className="not-italic text-amber-500 hover:underline">source ↗</a>}</p>
              </div>
            )
          })}
          {latest.findings.length > 0 && <a href={`/admin/contacts?from_lead=${leadId}`} className="inline-block text-xs border border-amber-600 text-amber-500 px-3 py-1 hover:bg-amber-600/10">Create contact from these findings →</a>}
          {missing.length > 0 && <p className="text-stone-500 text-xs">Not found yet: {missing.map(m => MISSING[m] || m).join(", ")}.</p>}
          <p className="text-stone-600 text-xs">{latestName} pass ({latest.model}) · {new Date(latest.at).toLocaleString("en-US")} · read {latest.pages.length} page{latest.pages.length === 1 ? "" : "s"}{latest.dropped ? ` · ${latest.dropped} unsupported answer${latest.dropped === 1 ? "" : "s"} discarded` : ""}. Nothing is saved to the registry unless you click Apply. Check each source is about this palenque, not a different brand.</p>
        </div>
      )}
    </div>
  )
}
