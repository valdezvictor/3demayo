"use client"
import { useCallback, useEffect, useState } from "react"

interface Req { id: number; brand_id: number; brand_name: string; brand_slug: string; owner_email: string; kind: "brand" | "expression" | "image"; payload: any; status: string; admin_note: string | null; created_at: string
  cur_description_es: string | null; cur_description_en: string | null; cur_website_url: string | null; cur_facebook_url: string | null; cur_instagram_url: string | null
  cur_expr_name: string | null; cur_species: string[] | null; cur_age_min: number | null; cur_age_max: number | null; cur_abv: number | null; cur_image: string | null }
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : Array.isArray(v) ? v.join(", ") || "—" : String(v))

function Row({ label, was, now }: { label: string; was: unknown; now: unknown }) {
  const changed = show(was) !== show(now)
  return <tr className={changed ? "" : "opacity-40"}><td className="pr-3 text-stone-500 align-top whitespace-nowrap">{label}</td><td className="pr-3 text-stone-500 align-top">{show(was)}</td><td className={changed ? "text-amber-400" : "text-stone-500"}>{show(now)}</td></tr>
}

export default function ClaimsPage() {
  const [items, setItems] = useState<Req[]>([]), [all, setAll] = useState(false), [err, setErr] = useState(""), [notes, setNotes] = useState<Record<number, string>>({}), [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await fetch(`/api/admin/brand-claims${all ? "?status=all" : ""}`); const d = await r.json(); if (!r.ok) throw new Error(d?.error || "Failed"); setItems(d) } catch (e: any) { setErr(e.message) } finally { setLoading(false) }
  }, [all])
  useEffect(() => { load() }, [load])
  async function act(id: number, action: "approve" | "reject") {
    setErr("")
    const r = await fetch("/api/admin/brand-claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note: notes[id] || "" }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "Failed"); else load()
  }
  return (
    <div className="p-6 max-w-5xl">
      <h1 className="text-xl text-stone-100">Brand claims</h1>
      <p className="text-stone-500 text-sm mt-1">Changes brand owners sent from their page. Nothing is public until you approve it. Approving also moves that owner’s contact to “Claimed”.</p>
      <label className="text-xs text-stone-400 flex gap-2 mt-3"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Show reviewed ones too</label>
      {err && <p className="text-red-400 text-sm mt-3">{err}</p>}
      {loading && <p className="text-stone-500 text-sm mt-3">Loading…</p>}
      {!loading && items.length === 0 && <p className="text-stone-500 text-sm mt-3">Nothing waiting.</p>}
      <div className="mt-4 space-y-3">
        {items.map(r => (
          <div key={r.id} className="border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-stone-100">{r.brand_name} <span className="text-stone-500 text-xs">· {r.kind === "brand" ? "brand details" : r.kind === "expression" ? (r.payload.remove ? "remove bottle" : r.payload.expression_id ? "edit bottle" : "new bottle") : "photo"} · from {r.owner_email} · {new Date(r.created_at).toISOString().slice(0, 10)}</span></span>
              <span className={r.status === "pending" ? "text-amber-400 text-xs" : "text-stone-500 text-xs"}>{r.status}{r.admin_note ? ` · ${r.admin_note}` : ""}</span>
            </div>
            <table className="mt-2 text-xs"><thead><tr className="text-stone-600"><td></td><td className="pr-3">Now</td><td>Proposed</td></tr></thead><tbody>
              {r.kind === "brand" && <>
                <Row label="Description (ES)" was={r.cur_description_es} now={r.payload.description_es} />
                <Row label="Description (EN)" was={r.cur_description_en} now={r.payload.description_en} />
                <Row label="Website" was={r.cur_website_url} now={r.payload.website_url} />
                <Row label="Facebook" was={r.cur_facebook_url} now={r.payload.facebook_url} />
                <Row label="Instagram" was={r.cur_instagram_url} now={r.payload.instagram_url} />
              </>}
              {r.kind === "expression" && <>
                <Row label="Name" was={r.cur_expr_name} now={r.payload.name} />
                <Row label="Species" was={r.cur_species} now={r.payload.species} />
                <Row label="Age min" was={r.cur_age_min} now={r.payload.age_min} />
                <Row label="Age max" was={r.cur_age_max} now={r.payload.age_max} />
                <Row label="ABV" was={r.cur_abv} now={r.payload.abv} />
              </>}
            </tbody></table>
            {r.kind === "image" && <div className="mt-2"><img src={r.payload.image_url} alt={r.payload.alt} className="max-h-56 border border-[#2a2a2a]" /><p className="text-xs text-stone-400 mt-1">For: {r.cur_expr_name} · alt: “{r.payload.alt}” · {r.payload.rights}. {r.cur_image ? "Replaces the current photo." : ""}</p></div>}
            {r.status === "pending" && (
              <div className="mt-3 flex flex-wrap gap-2 items-center">
                <input className={`${inp} max-w-xs`} placeholder="Note to keep (optional)" value={notes[r.id] || ""} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
                <button onClick={() => act(r.id, "approve")} className="bg-amber-600 text-black px-3 py-1 text-xs">Approve and publish</button>
                <button onClick={() => act(r.id, "reject")} className="border border-stone-600 text-stone-300 px-3 py-1 text-xs">Reject</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
