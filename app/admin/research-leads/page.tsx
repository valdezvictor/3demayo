"use client"
import { useCallback, useEffect, useState } from "react"
import FacilityPicker, { FacilityHit } from "../_components/FacilityPicker"
import VerifyControl from "../_components/VerifyControl"
import EnrichPanel from "./EnrichPanel"
import CreateListing from "./CreateListing"

interface Lead {
  id: number; facility_id: number | null; title: string; lead_type: string; source_url: string | null
  note: string | null; status: string; result_note: string | null; checked_at: string | null; created_at: string; updated_at: string
  facility_name: string | null; municipality: string | null; state: string | null; facility_slug: string | null
  enrichment: any | null; pasted_text: string | null
  verified_level: string | null; verified_at: string | null; verified_note: string | null
}

const STATUSES: { key: string; label: string }[] = [
  { key: "new", label: "New" }, { key: "checking", label: "Checking" }, { key: "works", label: "Works" },
  { key: "dead_end", label: "Dead end" }, { key: "applied", label: "Applied" },
]
const TYPES: { key: string; label: string }[] = [
  { key: "source_check", label: "Source check" }, { key: "spirit_type_check", label: "Spirit type" },
  { key: "duplicate_check", label: "Duplicate?" }, { key: "dom_check", label: "DOM check" },
  { key: "data_fix", label: "Data fix" }, { key: "contact_lookup", label: "Contact lookup" }, { key: "other", label: "Other" },
]
const typeLabel = (k: string) => TYPES.find(t => t.key === k)?.label || k
const badge: Record<string, string> = {
  new: "border-amber-600 text-amber-500", checking: "border-blue-700 text-blue-400",
  works: "border-green-700 text-green-500", dead_end: "border-stone-700 text-stone-500", applied: "border-purple-700 text-purple-400",
}
const safeHref = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null)

export default function ResearchLeadsPage() {
  const [items, setItems] = useState<Lead[]>([])
  const [filter, setFilter] = useState<string>("open")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ title: "", lead_type: "source_check", source_url: "", note: "" })
  const [facility, setFacility] = useState<FacilityHit | null>(null)
  const [autoEnrich, setAutoEnrich] = useState(true)
  const [editing, setEditing] = useState<number | null>(null)
  const [edit, setEdit] = useState({ title: "", lead_type: "source_check", source_url: "", note: "" })
  const [editFacility, setEditFacility] = useState<FacilityHit | null>(null)
  const [reRead, setReRead] = useState(true)
  const [q, setQ] = useState("")

  const load = useCallback(() => {
    fetch("/api/admin/research-leads")
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d?.error || "Could not load"); return d })
      .then((d: Lead[]) => { setItems(d); setError(""); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])
  useEffect(load, [load])

  async function patch(id: number, body: Record<string, unknown>) {
    const r = await fetch("/api/admin/research-leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Update failed"); return }
    setError(""); load()
  }

  function startEdit(l: Lead) {
    setEditing(l.id)
    setEdit({ title: l.title, lead_type: l.lead_type, source_url: l.source_url || "", note: l.note || "" })
    setEditFacility(l.facility_id && l.facility_name ? { id: l.facility_id, slug: l.facility_slug || "", name: l.facility_name, municipality: l.municipality || "", state: l.state || "" } : null)
    setReRead(true); setError("")
  }

  async function saveEdit(l: Lead) {
    const urlChanged = edit.source_url.trim() !== (l.source_url || "")
    const r = await fetch("/api/admin/research-leads", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: l.id, title: edit.title, lead_type: edit.lead_type, source_url: edit.source_url, note: edit.note, facility_id: editFacility?.id ?? null }),
    })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Could not save the changes"); return }
    setEditing(null); setError(""); load()
    if (urlChanged && reRead && edit.source_url.trim()) {
      const er = await fetch("/api/admin/research-leads/enrich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: l.id, provider: "anthropic" }) })
      if (!er.ok) { const ed = await er.json().catch(() => ({})); setError(`Saved, but reading the new source did not run: ${ed?.error || "unknown error"}`) }
      load()
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    const r = await fetch("/api/admin/research-leads", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, facility_id: facility?.id ?? null }),
    })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setError(d?.error || "Could not save"); return }
    const hadUrl = !!form.source_url.trim()
    setForm({ title: "", lead_type: "source_check", source_url: "", note: "" }); setFacility(null); setAdding(false); setError(""); load()
    if (autoEnrich && hadUrl && d?.id) {
      const er = await fetch("/api/admin/research-leads/enrich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: d.id, provider: "anthropic" }) })
      if (!er.ok) { const ed = await er.json().catch(() => ({})); setError(`Lead saved, but enrichment did not run: ${ed?.error || "unknown error"}`) }
      load()
    }
  }

  const counts = STATUSES.reduce<Record<string, number>>((m, s) => ({ ...m, [s.key]: items.filter(i => i.status === s.key).length }), {})
  // Search ignores the status tabs (a lead you are hunting for may be in any of them).
  const fold = (t: string | null | undefined) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  const words = fold(q).split(/\s+/).filter(Boolean)
  const hay = (l: Lead) => fold([l.title, l.facility_name, l.municipality, l.state, l.note, l.result_note, l.source_url].join(" "))
  const searching = words.length > 0
  const shown = items.filter(i => (searching ? words.every(w => hay(i).includes(w)) : filter === "all" ? true : filter === "open" ? i.status === "new" || i.status === "checking" || i.status === "works" : i.status === filter))
  // Leads you have actually worked on (changed after they were created), most recent first.
  const recent = items
    .filter(l => new Date(l.updated_at).getTime() - new Date(l.created_at).getTime() > 60000)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 6)

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif text-stone-100">Research Leads</h1>
          <p className="text-stone-500 text-sm">Findings to check before they touch the registry. Open the source, then mark whether it works.</p>
        </div>
        <button onClick={() => setAdding(a => !a)} className="text-sm border border-amber-600 text-amber-500 px-3 py-2 hover:bg-amber-600/10">{adding ? "Cancel" : "+ Add lead"}</button>
      </div>

      {error && <p className="mb-4 text-sm text-red-400 border border-red-900 bg-red-950/30 px-3 py-2">{error}</p>}

      {adding && (
        <form onSubmit={create} className="mb-6 border border-[#1e1e1e] bg-[#0a0a0a] p-5 space-y-3">
          <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="What needs checking?" className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={form.lead_type} onChange={e => setForm({ ...form, lead_type: e.target.value })} className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm">
              {TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
            <input value={form.source_url} onChange={e => setForm({ ...form, source_url: e.target.value })} placeholder="Source URL (https://…)" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          </div>
          <FacilityPicker value={facility} onPick={setFacility} />
          <textarea value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="What did you find, what should be checked?" rows={3} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          <label className="flex items-center gap-2 text-xs text-stone-400"><input type="checkbox" checked={autoEnrich} onChange={e => setAutoEnrich(e.target.checked)} /> Read the source site with Claude after saving (needs a source URL)</label>
          <button className="bg-amber-600 text-black text-sm px-4 py-2">Save lead</button>
        </form>
      )}

      <div className="flex items-center gap-2 mb-3">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search leads: name, town, note, link…" className="flex-1 bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
        {searching && <button onClick={() => setQ("")} className="text-xs border border-[#2a2a2a] text-stone-400 px-3 py-2 hover:text-stone-200">Clear</button>}
      </div>
      {searching && <p className="mb-3 text-xs text-stone-500">{shown.length} of {items.length} leads match, across all statuses.</p>}
      {!searching && recent.length > 0 && (
        <div className="mb-4 border border-[#1e1e1e] bg-[#0a0a0a] p-3 text-xs">
          <p className="text-stone-500 mb-2">Recently worked on (click to jump to it)</p>
          <div className="flex flex-wrap gap-2">
            {recent.map(l => (
              <button key={l.id} onClick={() => { setQ(l.title); setFilter("all") }} title={`Last changed ${String(l.updated_at).slice(0, 16).replace("T", " ")}`} className="max-w-full truncate border border-[#2a2a2a] text-stone-300 px-2 py-1 hover:border-amber-500 hover:text-amber-500">{l.title}</button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2 mb-5 text-xs">
        {[{ key: "open", label: `Open (${counts.new + counts.checking + counts.works || 0})` }, ...STATUSES.map(s => ({ key: s.key, label: `${s.label} (${counts[s.key] || 0})` })), { key: "all", label: `All (${items.length})` }].map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)} className={`px-3 py-1 border ${filter === t.key ? "border-amber-500 text-amber-500" : "border-[#2a2a2a] text-stone-500 hover:text-stone-300"}`}>{t.label}</button>
        ))}
      </div>

      {loading ? <p className="text-stone-600 text-sm animate-pulse">Loading…</p> : shown.length === 0 ? (
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 text-center text-stone-500 text-sm">No leads here.</div>
      ) : (
        <div className="space-y-3">
          {shown.map(l => {
            const href = safeHref(l.source_url)
            return (
              <div key={l.id} className="border border-[#1e1e1e] bg-[#0a0a0a] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-stone-100 font-medium">{l.title}</p>
                    <p className="text-stone-500 text-xs mt-1">
                      {typeLabel(l.lead_type)}
                      {l.facility_name && <> · {l.facility_name} ({l.municipality}, {l.state})</>}
                    </p>
                  </div>
                  <span className={`shrink-0 text-xs px-2 py-1 border ${badge[l.status] || "border-stone-700 text-stone-500"}`}>{STATUSES.find(s => s.key === l.status)?.label || l.status}</span>
                </div>
                {editing === l.id ? (
                  <div className="mt-3 border border-[#2a2a2a] bg-[#0f0f0f] p-4 space-y-3">
                    <input value={edit.title} onChange={e => setEdit({ ...edit, title: e.target.value })} placeholder="Title" className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select value={edit.lead_type} onChange={e => setEdit({ ...edit, lead_type: e.target.value })} className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm">
                        {TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                      </select>
                      <input value={edit.source_url} onChange={e => setEdit({ ...edit, source_url: e.target.value })} placeholder="Source URL (https://…)" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
                    </div>
                    <FacilityPicker value={editFacility} onPick={setEditFacility} />
                    <textarea value={edit.note} onChange={e => setEdit({ ...edit, note: e.target.value })} rows={3} placeholder="Note" className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
                    <p className="text-xs text-stone-500">Changing the source URL clears this lead&rsquo;s AI findings, because they came from the old page.</p>
                    <label className="flex items-center gap-2 text-xs text-stone-400"><input type="checkbox" checked={reRead} onChange={e => setReRead(e.target.checked)} /> Read the new source with Claude after saving (only if the URL changed)</label>
                    <div className="flex gap-2 text-xs">
                      <button onClick={() => saveEdit(l)} className="bg-amber-600 text-black px-4 py-2">Save changes</button>
                      <button onClick={() => setEditing(null)} className="border border-[#2a2a2a] text-stone-400 px-4 py-2 hover:text-stone-200">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    {l.note && <p className="text-stone-400 text-sm mt-3">{l.note}</p>}
                    <button onClick={() => startEdit(l)} className="mt-2 text-xs text-stone-500 hover:text-amber-500">Edit lead</button>
                  </>
                )}
                {href && <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sm text-amber-500 hover:underline break-all">Open source ↗ <span className="text-stone-600 text-xs">{href.replace(/^https?:\/\//, "").slice(0, 70)}</span></a>}
                <textarea
                  defaultValue={l.result_note || ""}
                  onBlur={e => { if ((e.target.value || "") !== (l.result_note || "")) patch(l.id, { result_note: e.target.value }) }}
                  placeholder="What happened when you checked it?"
                  rows={2}
                  className="w-full mt-3 bg-[#111] border border-[#2a2a2a] text-stone-300 px-3 py-2 text-sm"
                />
                <EnrichPanel key={`${l.id}-${l.pasted_text ? l.pasted_text.length : 0}`} leadId={l.id} hasUrl={!!href || !!l.pasted_text} facilityName={l.facility_name} pastedText={l.pasted_text} enrichment={l.enrichment} onDone={load} />
                {!l.facility_id && <CreateListing key={`c${l.id}`} leadId={l.id} title={l.title} onDone={load} onError={setError} />}
                {l.facility_id && (() => {
                  const mm = l.title.match(/^Maestro (.+?) \(/); const bn = l.title.match(/^New brand: (.+?) \(/)
                  const qs = new URLSearchParams({ facility_id: String(l.facility_id), facility_name: l.facility_name || "", municipality: l.municipality || "", state: l.state || "", q: bn ? bn[1] : "", maestro: mm ? mm[1] : "", src: href || "" })
                  return <a href={`/admin/brands?${qs}`} className="inline-block mt-3 mr-3 text-xs border border-[#2a2a2a] text-stone-400 px-3 py-1 hover:border-amber-500 hover:text-amber-500">Link to a brand →</a>
                })()}
                {l.facility_id && <VerifyControl key={`v${l.id}${l.verified_level}`} facilityId={Number(l.facility_id)} level={l.verified_level} at={l.verified_at} note={l.verified_note} onSaved={load} onError={setError} />}
                <div className="flex flex-wrap gap-2 mt-3 text-xs">
                  {STATUSES.filter(s => s.key !== l.status).map(s => (
                    <button key={s.key} onClick={() => patch(l.id, { status: s.key })} className="border border-[#2a2a2a] text-stone-400 px-3 py-1 hover:border-amber-500 hover:text-amber-500">Mark {s.label.toLowerCase()}</button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
