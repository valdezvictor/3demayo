"use client"
import { useState } from "react"

const STATES = ["Aguascalientes","Durango","Estado de México","Guanajuato","Guerrero","Michoacán","Morelos","Oaxaca","Puebla","San Luis Potosí","Tamaulipas","Zacatecas"]

// "New producer: ACME S.A. (Santiago Matatlán, Oaxaca)" -> { name: "ACME S.A.", municipality: "Santiago Matatlán", state: "Oaxaca" }
export function guessFromTitle(title: string) {
  let t = title.replace(/^new producer:\s*/i, "").trim()
  let municipality = "", state = ""
  const m = t.match(/\(([^(),]+),\s*([^()]+)\)\s*$/)
  if (m) { municipality = m[1].trim(); state = m[2].trim(); t = t.slice(0, m.index).trim() }
  return { name: t, municipality, state }
}

export default function CreateListing({ leadId, title, onDone, onError }: {
  leadId: number; title: string; onDone: () => void; onError: (m: string) => void
}) {
  const g = guessFromTitle(title)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(g.name)
  const [state, setState] = useState(g.state || "Oaxaca")
  const [municipality, setMunicipality] = useState(g.municipality)
  const [type, setType] = useState("palenque")
  const [busy, setBusy] = useState(false)
  const [dups, setDups] = useState<{ id: number; name: string; municipality: string; state: string }[]>([])

  async function create(force: boolean) {
    setBusy(true); onError("")
    try {
      const r = await fetch("/api/admin/research-leads/create-listing", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_id: leadId, name, state, municipality, facility_type: type, force }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.status === 409 && d?.duplicates?.length) { setDups(d.duplicates); return }
      if (!r.ok) { onError(d?.error || "Could not create the listing"); return }
      setOpen(false); setDups([]); onDone()
    } finally { setBusy(false) }
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="mt-3 text-xs border border-[#2a2a2a] text-stone-400 px-3 py-1 hover:border-amber-500 hover:text-amber-500">Create a new listing from this lead</button>
  }
  const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"
  return (
    <div className="mt-3 border border-[#2a2a2a] p-3 text-sm">
      <p className="text-stone-400 text-xs mb-2">Creates a listing as a <b>basic profile</b> (name, place and species only, no contact info or story text) marked Not verified, then links this lead to it. Use the place the producer names.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-stone-500">Name<input className={inp} value={name} onChange={e => setName(e.target.value)} /></label>
        <label className="text-xs text-stone-500">Type
          <select className={inp} value={type} onChange={e => setType(e.target.value)}>
            <option value="palenque">Palenque</option><option value="fabrica">Fábrica</option><option value="vinata">Vinata</option>
          </select></label>
        <label className="text-xs text-stone-500">State
          <select className={inp} value={state} onChange={e => setState(e.target.value)}>
            {STATES.map(s => <option key={s}>{s}</option>)}
          </select></label>
        <label className="text-xs text-stone-500">Municipality<input className={inp} value={municipality} onChange={e => setMunicipality(e.target.value)} /></label>
      </div>
      {dups.length > 0 && (
        <div className="mt-3 border border-amber-700 p-2 text-xs text-amber-400">
          A listing with this name already exists: {dups.map(d => `#${d.id} ${d.name} (${d.municipality}, ${d.state})`).join("; ")}.
          Use <b>Edit lead</b> to link to it instead, or create anyway if it is a different place.
          <div className="mt-2"><button disabled={busy} onClick={() => create(true)} className="border border-amber-700 px-3 py-1 hover:bg-amber-900/30">Create anyway</button></div>
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <button disabled={busy || !name.trim() || !municipality.trim()} onClick={() => create(false)} className="bg-amber-600 text-black px-3 py-1 text-xs disabled:opacity-40">{busy ? "Creating…" : "Create listing"}</button>
        <button onClick={() => { setOpen(false); setDups([]) }} className="text-xs text-stone-500 hover:text-stone-300">Cancel</button>
      </div>
    </div>
  )
}
