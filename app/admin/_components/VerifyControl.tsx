"use client"
import { useState } from "react"

export const VERIFY_LEVELS = [
  { key: "none", label: "Not verified" },
  { key: "site", label: "From their own site" },
  { key: "producer", label: "With the producer" },
  { key: "certificate", label: "By certificate" },
]

// Sets a listing's verification level and a private note (link, call date, document).
export default function VerifyControl({ facilityId, level, at, note, onSaved, onError }: {
  facilityId: number; level: string | null; at: string | null; note: string | null; onSaved: () => void; onError: (m: string) => void
}) {
  const cur = level || "none"
  const [sel, setSel] = useState(cur)
  const [text, setText] = useState(note || "")
  const [busy, setBusy] = useState(false)
  const dirty = sel !== cur || (sel !== "none" && text.trim() !== (note || "").trim())

  async function save() {
    setBusy(true)
    try {
      const r = await fetch("/api/admin/facility-verification", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facility_id: facilityId, level: sel, note: text }) })
      if (!r.ok) { const d = await r.json().catch(() => ({})); onError(d?.error || "Could not save the verification"); return }
      onError(""); onSaved()
    } finally { setBusy(false) }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
      <span className={cur === "none" ? "text-stone-500" : "text-green-500"}>Verificado: {VERIFY_LEVELS.find(l => l.key === cur)?.label}{at ? ` · ${String(at).slice(0, 10)}` : ""}</span>
      <select value={sel} onChange={e => setSel(e.target.value)} className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1">
        {VERIFY_LEVELS.map(l => <option key={l.key} value={l.key}>{l.label}</option>)}
      </select>
      {sel !== "none" && <input value={text} onChange={e => setText(e.target.value)} maxLength={300} placeholder="How: link, call date, document (private)" className="flex-1 min-w-[12rem] bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1" />}
      <button type="button" onClick={save} disabled={!dirty || busy} className="border border-amber-600 text-amber-500 px-3 py-1 hover:bg-amber-600/10 disabled:opacity-40">{busy ? "Saving…" : "Save"}</button>
    </div>
  )
}
