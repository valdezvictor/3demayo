"use client"
import { useCallback, useEffect, useState } from "react"
import { STAGES, cleanRow, mapHeaders, parseCsv } from "@/lib/brandContacts"

interface Item { id: number; person_name: string | null; brand_name: string | null; brand_id: number | null; brand_slug: string | null; email: string | null; phone: string | null; instagram_handle: string | null; facebook_url: string | null; website_url: string | null; location: string | null; stage: string; notes: string | null; last_contacted_at: string | null }
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm"
const STAGE_ES: Record<string, string> = { new: "New", invited: "Invited", replied: "Replied", claimed: "Claimed", live: "Live", declined: "Declined", do_not_contact: "Do not contact" }

async function api(body: Record<string, unknown>) {
  const r = await fetch("/api/admin/brand-contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error || "Failed")
  return d
}

function AddOne({ onDone, onError }: { onDone: (m: string) => void; onError: (m: string) => void }) {
  const [brands, setBrands] = useState<{ id: number; brand_name: string; contact_email: string | null }[]>([]), [brandId, setBrandId] = useState(""), [name, setName] = useState(""), [email, setEmail] = useState("")
  useEffect(() => { fetch("/api/admin/brands").then(r => r.ok ? r.json() : []).then(setBrands).catch(() => {}) }, [])
  const chosen = brands.find(b => String(b.id) === brandId)
  async function add(fromBrand: boolean) {
    onError("")
    try { const d = await api(fromBrand ? { action: "add_from_brand", brand_id: Number(brandId) } : { action: "add", brand_id: Number(brandId), person_name: name, email }); onDone(d.created ? "Contact added. Click “Invite…” on it to preview the email." : "That email was already a contact; it is now linked to this brand."); setName(""); setEmail("") } catch (e: any) { onError(e.message) }
  }
  return (
    <div className="mt-4 border border-[#2a2a2a] p-3">
      <p className="text-stone-300 text-sm">Add one contact</p>
      <p className="text-stone-500 text-xs mt-1">Pick the brand, then either use the contact email already saved on that brand (Brands → Contact email) or type one.</p>
      <div className="flex flex-wrap gap-2 mt-2">
        <select className={inp} value={brandId} onChange={e => setBrandId(e.target.value)}><option value="">Brand…</option>{brands.map(b => <option key={b.id} value={b.id}>{b.brand_name}{b.contact_email ? " ✉" : ""}</option>)}</select>
        {chosen?.contact_email && <button className="bg-amber-600 text-black px-3 py-1 text-xs" onClick={() => add(true)}>Use saved email ({chosen.contact_email})</button>}
        <input className={inp} placeholder="Name (optional)" value={name} onChange={e => setName(e.target.value)} />
        <input className={inp} placeholder="email@example.com" value={email} onChange={e => setEmail(e.target.value)} />
        <button disabled={!brandId || !email} className="border border-stone-600 text-stone-300 px-3 py-1 text-xs disabled:opacity-40" onClick={() => add(false)}>Add</button>
      </div>
    </div>
  )
}

export default function BrandContactsPage() {
  const [items, setItems] = useState<Item[]>([]), [counts, setCounts] = useState<Record<string, number>>({})
  const [preview, setPreview] = useState<{ id: number; blocked: string | null; to: string; subject: string; text: string; met: string } | null>(null)
  const [q, setQ] = useState(""), [stage, setStage] = useState(""), [only, setOnly] = useState("")
  const [err, setErr] = useState(""), [msg, setMsg] = useState(""), [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null), [fileName, setFileName] = useState("")
  const [prev, setPrev] = useState<any>(null), [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const sp = new URLSearchParams(); if (q) sp.set("q", q); if (stage) sp.set("stage", stage); if (only) sp.set("only", only)
      const r = await fetch(`/api/admin/brand-contacts?${sp}`); const d = await r.json()
      if (!r.ok) throw new Error(d?.error || "Failed"); setItems(d.items); setCounts(d.counts)
    } catch (e: any) { setErr(e.message) } finally { setLoading(false) }
  }, [q, stage, only])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function pick(f: File | undefined) {
    setErr(""); setMsg(""); setPrev(null); setRows(null); if (!f) return
    setFileName(f.name)
    const table = parseCsv(await f.text())
    if (table.length < 2) { setErr("The file needs a header row and at least one data row."); return }
    const map = mapHeaders(table[0])
    if (!Object.values(map).length) { setErr("No known columns found. Use headers like name, brand, email, phone, instagram, facebook, website, notes."); return }
    const out = table.slice(1).map(r => { const o: Record<string, unknown> = {}; for (const [i, k] of Object.entries(map)) o[k] = r[Number(i)]; return o })
    setRows(out)
    try { setBusy(true); setPrev(await api({ action: "preview", rows: out })) } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  async function doImport() {
    if (!rows) return
    setBusy(true); setErr("")
    try { const d = await api({ action: "import", rows, source: "own_network" }); setMsg(`Imported ${d.inserted} contacts.`); setRows(null); setPrev(null); setFileName(""); load() }
    catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  async function update(id: number, patch: Record<string, unknown>) {
    try { await api({ action: "update", id, ...patch }); load() } catch (e: any) { setErr(e.message) }
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0)

  return (
    <div className="p-6 max-w-6xl">
      <h1 className="text-xl text-stone-100">Brand contacts</h1>
      <p className="text-stone-500 text-sm mt-1">Private. People behind mezcal brands from your own network, with a simple pipeline. Nothing here is shown on the public site.</p>
      {err && <p className="text-red-400 text-sm mt-3">{err}</p>}
      {msg && <p className="text-green-400 text-sm mt-3">{msg}</p>}

      <AddOne onDone={(m: string) => { setMsg(m); load() }} onError={setErr} />

      <div className="mt-4 border border-[#2a2a2a] p-3">
        <p className="text-stone-300 text-sm">Import from a spreadsheet (CSV)</p>
        <p className="text-stone-500 text-xs mt-1">Export your sheet as CSV. Recognized headers (English or Spanish): name, brand, email, phone/whatsapp, instagram, facebook, website, location, notes, stage. A row needs at least an email, a Facebook address, or a name. Duplicates are skipped by email, then Facebook address, then name + brand, so re-importing is safe. Use only contacts you have a real relationship with or who published their contact details for business.</p>
        <input type="file" accept=".csv,text/csv" className="mt-2 text-xs text-stone-400" onChange={e => pick(e.target.files?.[0])} />
        {prev && (
          <div className="mt-3 text-sm text-stone-300">
            <p>{fileName}: {prev.summary.rows} rows → <b>{prev.summary.new} new</b>, {prev.summary.already_have} already here, {prev.summary.duplicates_in_file} repeated in the file, {prev.summary.no_identifier} skipped (no email, Facebook or name). {prev.summary.matched_to_brand} match a brand already on the site; {prev.summary.with_email} have an email.</p>
            {prev.sample.length > 0 && <ul className="text-xs text-stone-500 mt-1 list-disc pl-5">{prev.sample.map((s: any, i: number) => <li key={i}>{s.person_name || "(no name)"} · {s.brand_name || "(no brand)"} {s.brand_matched ? "· brand found" : ""} {s.email ? `· ${s.email}` : ""}</li>)}</ul>}
            <button disabled={busy || prev.summary.new === 0} onClick={doImport} className="mt-2 bg-amber-600 text-black px-4 py-1.5 text-sm disabled:opacity-40">{busy ? "Importing…" : `Import ${prev.summary.new} contacts`}</button>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 items-center">
        <input className={`${inp} w-64`} placeholder="Search name, brand, email, notes" value={q} onChange={e => setQ(e.target.value)} />
        <select className={inp} value={stage} onChange={e => setStage(e.target.value)}><option value="">All stages ({total})</option>{STAGES.map(s => <option key={s} value={s}>{STAGE_ES[s]} ({counts[s] || 0})</option>)}</select>
        <select className={inp} value={only} onChange={e => setOnly(e.target.value)}><option value="">Everyone</option><option value="nobrand">Not linked to a brand</option><option value="noemail">No email</option></select>
        <button className="text-xs text-stone-400 underline" onClick={async () => { try { const d = await api({ action: "relink" }); setMsg(`Linked ${d.linked} contacts to brands by name.`); load() } catch (e: any) { setErr(e.message) } }}>Match unlinked to brands</button>
      </div>

      <div className="mt-3 space-y-2">
        {loading && <p className="text-stone-500 text-sm">Loading…</p>}
        {preview && <div className="border border-amber-700 bg-[#14110a] p-3 text-sm">
          <p className="text-stone-200">To: {preview.to}</p><p className="text-stone-200">Subject: {preview.subject}</p>
          <label className="text-xs text-stone-400 block mt-1">How you know them: <select className={inp} value={preview.met} onChange={async e => { try { const d = await api({ action: "invite_preview", id: preview.id, met: e.target.value }); setPreview({ id: preview.id, ...d }) } catch (x: any) { setErr(x.message) } }}><option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="none">Not stated</option></select></label>
          <pre className="whitespace-pre-wrap text-xs text-stone-400 mt-2">{preview.text}</pre>
          {preview.blocked ? <p className="text-red-400 text-xs mt-2">Cannot send: {preview.blocked}</p>
            : <button className="mt-2 bg-amber-600 text-black px-3 py-1 text-xs" onClick={async () => { try { await api({ action: "invite_send", id: preview.id, met: preview.met }); setMsg(`Invite sent to ${preview.to}.`); setPreview(null); load() } catch (e: any) { setErr(e.message) } }}>Send this email</button>}
          <button className="ml-3 text-xs text-stone-400 underline" onClick={() => setPreview(null)}>Close</button>
        </div>}
        {!loading && items.length === 0 && <p className="text-stone-500 text-sm">No contacts match.</p>}
        {items.map(c => (
          <div key={c.id} className="border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="text-stone-100">{c.person_name || "(no name)"} <span className="text-stone-500">· {c.brand_name || "no brand"}</span>
                {c.brand_slug ? <a className="text-amber-500 text-xs ml-2" href={`/admin/brands`}>brand on site</a> : c.brand_name ? <span className="text-stone-600 text-xs ml-2">not on site yet</span> : null}</span>
              <select className={inp} value={c.stage} onChange={e => update(c.id, { stage: e.target.value })}>{STAGES.map(s => <option key={s} value={s}>{STAGE_ES[s]}</option>)}</select>
            </div>
            <p className="text-xs text-stone-500 mt-1">{[c.email, c.phone, c.instagram_handle && `@${c.instagram_handle}`, c.location].filter(Boolean).join(" · ") || "no contact details"}
              {c.facebook_url && <> · <a className="text-amber-500" href={c.facebook_url} target="_blank" rel="noopener noreferrer">Facebook</a></>}
              {c.website_url && <> · <a className="text-amber-500" href={c.website_url} target="_blank" rel="noopener noreferrer">Site</a></>}
              {c.brand_id && c.email && <> · <button className="text-amber-500 underline" onClick={async () => { try { const d = await api({ action: "invite_preview", id: c.id }); setPreview({ id: c.id, ...d }) } catch (e: any) { setErr(e.message) } }}>Invite…</button></>}
              {c.brand_id && c.email && <> · <button className="text-amber-500 underline" onClick={async () => { try { await fetch("/api/admin/brand-owners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "add", brand_id: c.brand_id, email: c.email }) }).then(async r => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Failed") }); setMsg(`${c.email} can now sign in at /mi-marca for ${c.brand_name}.`) } catch (e: any) { setErr(e.message) } }}>Make owner</button></>}
              {c.last_contacted_at && <> · last contacted {new Date(c.last_contacted_at).toISOString().slice(0, 10)}</>}</p>
            <input className={`${inp} w-full mt-2`} defaultValue={c.notes || ""} placeholder="Notes" maxLength={1000} onBlur={e => { if ((e.target.value || "") !== (c.notes || "")) update(c.id, { notes: e.target.value }) }} />
          </div>
        ))}
      </div>
    </div>
  )
}
