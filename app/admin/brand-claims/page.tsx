"use client"
import { useCallback, useEffect, useState } from "react"

interface Req { id: number; brand_id: number; brand_name: string; brand_slug: string; owner_email: string; kind: "brand" | "expression" | "image"; payload: any; status: string; admin_note: string | null; created_at: string
  cur_description_es: string | null; cur_description_en: string | null; cur_website_url: string | null; cur_facebook_url: string | null; cur_instagram_url: string | null
  palenque_notes: string[]; cur_expr_name: string | null; cur_species: string[] | null; cur_age_min: number | null; cur_age_max: number | null; cur_abv: number | null; cur_image: string | null }
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"
const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : Array.isArray(v) ? v.join(", ") || "—" : String(v))

function Row({ label, was, now }: { label: string; was: unknown; now: unknown }) {
  const changed = show(was) !== show(now)
  return <tr className={changed ? "" : "opacity-40"}><td className="pr-3 text-stone-500 align-top whitespace-nowrap">{label}</td><td className="pr-3 text-stone-500 align-top">{show(was)}</td><td className={changed ? "text-amber-400" : "text-stone-500"}>{show(now)}</td></tr>
}

interface Cr { id: number; brand_name: string; brand_slug: string; name: string; email: string; phone: string | null; role: string | null; palenque_name: string | null; proof_url: string | null; message: string | null; match_level: string; match_notes: string[]; status: string; admin_note: string | null; created_at: string; brand_contact_email: string | null; brand_contact_phone: string | null }
function Requests() {
  const [rows, setRows] = useState<Cr[]>([]), [err, setErr] = useState(""), [notes, setNotes] = useState<Record<number, string>>({}), [msg, setMsg] = useState("")
  const load = useCallback(async () => { const r = await fetch("/api/admin/brand-claim-requests"); if (r.ok) setRows(await r.json()) }, [])
  useEffect(() => { load() }, [load])
  async function act(id: number, action: string) {
    setErr(""); setMsg("")
    const r = await fetch("/api/admin/brand-claim-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note: notes[id] || "" }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "Failed"); else { setMsg(action === "approve" ? (d.emailed ? "Approved. They were emailed how to sign in." : "Approved. Email could not be sent; tell them to sign in at /mi-marca.") : "Rejected."); load() }
  }
  const color: Record<string, string> = { high: "text-green-400", medium: "text-amber-400", low: "text-stone-400" }
  if (!rows.length) return null
  return (
    <div className="mb-8"><h2 className="text-stone-100">Ownership requests</h2>
      <p className="text-stone-500 text-xs">From the “¿Es tu marca?” box. Approving makes that email an owner of the brand and emails them how to sign in. Checks are plain comparisons, not proof; look before approving.</p>
      {err && <p className="text-red-400 text-sm">{err}</p>}{msg && <p className="text-green-400 text-sm">{msg}</p>}
      <div className="mt-3 space-y-3">{rows.map(r => (
        <div key={r.id} className="border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-stone-100">{r.brand_name} <span className="text-stone-500 text-xs">· {r.name} · {r.email}{r.phone ? ` · ${r.phone}` : ""} · {new Date(r.created_at).toISOString().slice(0, 10)}</span></span>
            <span className={`text-xs ${color[r.match_level]}`}>match: {r.match_level} · {r.status}</span></div>
          <p className="text-xs text-stone-500 mt-1">{[r.role, r.palenque_name && `palenque: ${r.palenque_name}`].filter(Boolean).join(" · ")}{r.proof_url && <> · <a className="text-amber-500" href={r.proof_url} target="_blank" rel="noopener noreferrer">link they sent</a></>}</p>
          {r.message && <p className="text-xs text-stone-300 mt-1">“{r.message}”</p>}
          <ul className="text-xs text-stone-400 mt-2 list-disc ml-4">{r.match_notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
          {r.status === "pending" && <div className="mt-2 flex flex-wrap gap-2"><input className={`${inp} max-w-xs`} placeholder="Note (optional)" value={notes[r.id] || ""} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
            <button onClick={() => act(r.id, "approve")} className="bg-amber-600 text-black px-3 py-1 text-xs">Approve as owner</button><button onClick={() => act(r.id, "reject")} className="border border-stone-600 text-stone-300 px-3 py-1 text-xs">Reject</button></div>}
        </div>))}</div></div>
  )
}

function PalenqueRequests() {
  const [rows, setRows] = useState<any[]>([]), [err, setErr] = useState(""), [msg, setMsg] = useState(""), [notes, setNotes] = useState<Record<number, string>>({})
  const load = useCallback(async () => { const r = await fetch("/api/admin/palenque-claim-requests"); if (r.ok) setRows(await r.json()) }, [])
  useEffect(() => { load() }, [load])
  async function act(id: number, action: string) {
    setErr(""); const r = await fetch("/api/admin/palenque-claim-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note: notes[id] || "" }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "Failed"); else { setMsg(action === "approve" ? (d.emailed ? "Approved. They were emailed how to sign in." : "Approved. Email could not be sent; tell them to sign in at /mi-palenque.") : "Rejected."); load() }
  }
  const pend = rows.filter(r => r.status === "pending"); if (!pend.length) return null
  return (
    <div className="mb-8"><h2 className="text-stone-100">Palenque ownership requests</h2>
      <p className="text-stone-500 text-xs">From the claim box on palenque pages. Approving makes that email an owner of the palenque and emails them how to sign in at /mi-palenque. Checks are plain comparisons, not proof; look before approving.</p>
      {err && <p className="text-red-400 text-sm">{err}</p>}{msg && <p className="text-green-400 text-sm">{msg}</p>}
      <div className="mt-3 space-y-3">{pend.map(r => (
        <div key={r.id} className="border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-stone-100">{r.facility_name} <span className="text-stone-500 text-xs">· {r.municipality}, {r.state} · {r.name} · {r.email}{r.phone ? ` · ${r.phone}` : ""}</span></span><span className="text-xs text-stone-400">match: {r.match_level}</span></div>
          <p className="text-xs text-stone-500 mt-1">{[r.role, r.brand_names && `brands: ${r.brand_names}`].filter(Boolean).join(" · ")}{r.proof_url && <> · <a className="text-amber-500" href={r.proof_url} target="_blank" rel="noopener noreferrer">link they sent</a></>}</p>
          {r.message && <p className="text-xs text-stone-300 mt-1">“{r.message}”</p>}
          <ul className="text-xs text-stone-400 mt-2 list-disc ml-4">{r.match_notes.map((n: string, i: number) => <li key={i}>{n}</li>)}</ul>
          <div className="mt-2 flex flex-wrap gap-2"><input className={`${inp} max-w-xs`} placeholder="Note (optional)" value={notes[r.id] || ""} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
            <button onClick={() => act(r.id, "approve")} className="bg-amber-600 text-black px-3 py-1 text-xs">Approve as owner</button><button onClick={() => act(r.id, "reject")} className="border border-stone-600 text-stone-300 px-3 py-1 text-xs">Reject</button></div>
        </div>))}</div></div>
  )
}

const D = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : Array.isArray(v) ? v.join(", ") || "—" : String(v))
function PalenqueEdits() {
  const [rows, setRows] = useState<any[]>([]), [err, setErr] = useState(""), [notes, setNotes] = useState<Record<number, string>>({})
  const load = useCallback(async () => { const r = await fetch("/api/admin/palenque-edits"); if (r.ok) setRows(await r.json()) }, [])
  useEffect(() => { load() }, [load])
  async function act(id: number, action: string) {
    setErr(""); const r = await fetch("/api/admin/palenque-edits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note: notes[id] || "" }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "Failed"); else load()
  }
  if (!rows.length) return null
  return (
    <div className="mb-8"><h2 className="text-stone-100">Palenque edits</h2>
      <p className="text-stone-500 text-xs">Changes palenque owners sent from /mi-palenque. Nothing is public until you approve it. If a palenque is on a Basic profile, website, phone and story stay hidden publicly until its profile is set to Full.</p>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="mt-3 space-y-3">{rows.map(r => (
        <div key={r.id} className="border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-stone-100">{r.name} <span className="text-stone-500 text-xs">· {r.municipality}, {r.state} · {r.owner_email} · {new Date(r.created_at).toISOString().slice(0, 10)} · profile: {r.profile_mode}</span></span><span className="text-amber-400 text-xs">{r.status}</span></div>
          <table className="mt-2 text-xs"><thead><tr className="text-stone-600"><td></td><td className="pr-3">Now</td><td>Proposed</td></tr></thead><tbody>
            {([["Description (ES)", r.cur_highlight_es, r.payload.highlight_es], ["Description (EN)", r.cur_highlight_en, r.payload.highlight_en], ["Agaves", r.cur_agave_species, r.payload.agave_species], ["Website", r.cur_website, r.payload.website], ["Phone", r.cur_phone, r.payload.phone]] as [string, unknown, unknown][]).map(([l, was, now]) =>
              <tr key={l} className={D(was) === D(now) ? "opacity-40" : ""}><td className="pr-3 text-stone-500 align-top whitespace-nowrap">{l}</td><td className="pr-3 text-stone-500 align-top">{D(was)}</td><td className={D(was) === D(now) ? "text-stone-500" : "text-amber-400"}>{D(now)}</td></tr>)}
          </tbody></table>
          {r.status === "pending" && <div className="mt-2 flex flex-wrap gap-2"><input className={`${inp} max-w-xs`} placeholder="Note (optional)" value={notes[r.id] || ""} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
            <button onClick={() => act(r.id, "approve")} className="bg-amber-600 text-black px-3 py-1 text-xs">Approve and publish</button><button onClick={() => act(r.id, "reject")} className="border border-stone-600 text-stone-300 px-3 py-1 text-xs">Reject</button></div>}
        </div>))}</div></div>
  )
}

function PalenqueOwners() {
  const [rows, setRows] = useState<any[]>([]), [slug, setSlug] = useState(""), [email, setEmail] = useState(""), [err, setErr] = useState("")
  const load = useCallback(async () => { const r = await fetch("/api/admin/palenque-owners"); if (r.ok) setRows(await r.json()) }, [])
  useEffect(() => { load() }, [load])
  async function add() {
    setErr(""); const r = await fetch("/api/admin/palenque-owners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, email }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "Failed"); else { setSlug(""); setEmail(""); load() }
  }
  async function del(id: number) { await fetch(`/api/admin/palenque-owners?id=${id}`, { method: "DELETE" }); load() }
  return (
    <div className="mb-8"><h2 className="text-stone-100">Palenque owners</h2>
      <p className="text-stone-500 text-xs">Emails that can sign in at /mi-palenque. Approving a palenque ownership request adds one automatically; use this to add or remove one by hand (slug is the end of the palenque page address).</p>
      <div className="mt-2 flex flex-wrap gap-2"><input className={`${inp} max-w-[14rem]`} placeholder="palenque-slug" value={slug} onChange={e => setSlug(e.target.value)} /><input className={`${inp} max-w-xs`} placeholder="owner email" value={email} onChange={e => setEmail(e.target.value)} /><button onClick={add} className="bg-amber-600 text-black px-3 py-1 text-xs">Add owner</button></div>
      {err && <p className="text-red-400 text-sm mt-1">{err}</p>}
      <ul className="mt-2 text-xs text-stone-400 space-y-1">{rows.map(o => <li key={o.id}>{o.name} <span className="text-stone-600">({o.slug})</span> · {o.email}{o.last_login_at ? ` · last sign-in ${new Date(o.last_login_at).toISOString().slice(0, 10)}` : " · never signed in"} · <button className="text-red-400" onClick={() => del(o.id)}>remove</button></li>)}</ul>
    </div>
  )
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
      <Requests />
      <PalenqueRequests />
      <PalenqueEdits />
      <PalenqueOwners />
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
                <Row label="Palenque (not applied automatically)" was="—" now={r.payload.palenque_name} />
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
            {r.palenque_notes.length > 0 && <ul className="text-xs text-amber-300 mt-2 list-disc ml-4">{r.palenque_notes.map((n, i) => <li key={i}>{n}</li>)}<li className="text-stone-400">Approving does not link the palenque. Do that in Brands once you have confirmed it.</li></ul>}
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
