"use client"
import { useEffect, useState } from "react"

export interface FacilityHit { id: number; slug: string; name: string; municipality: string; state: string }

// Type two letters of a listing name or municipality, pick the match.
export default function FacilityPicker({ value, onPick }: { value: FacilityHit | null; onPick: (f: FacilityHit | null) => void }) {
  const [q, setQ] = useState("")
  const [hits, setHits] = useState<FacilityHit[]>([])

  useEffect(() => {
    if (value || q.trim().length < 2) { setHits([]); return }
    const t = setTimeout(() => {
      fetch(`/api/admin/facility-search?q=${encodeURIComponent(q.trim())}`)
        .then(r => (r.ok ? r.json() : []))
        .then(d => setHits(Array.isArray(d) ? d : []))
        .catch(() => setHits([]))
    }, 250)
    return () => clearTimeout(t)
  }, [q, value])

  if (value) {
    return (
      <div className="flex items-center justify-between border border-[#2a2a2a] bg-[#111] px-3 py-2 text-sm">
        <span className="text-stone-200">{value.name} <span className="text-stone-500">· {value.municipality}, {value.state}</span></span>
        <button type="button" onClick={() => onPick(null)} className="text-xs text-stone-500 hover:text-amber-500">change</button>
      </div>
    )
  }
  return (
    <div className="relative">
      <input
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="Search a listing by name or municipality"
        className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-amber-500/50"
      />
      {hits.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full border border-[#2a2a2a] bg-[#0f0f0f] max-h-64 overflow-auto">
          {hits.map(h => (
            <li key={h.id}>
              <button type="button" onClick={() => { onPick(h); setQ("") }} className="w-full text-left px-3 py-2 text-sm text-stone-300 hover:bg-[#1a1a1a]">
                {h.name} <span className="text-stone-500">· {h.municipality}, {h.state}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
