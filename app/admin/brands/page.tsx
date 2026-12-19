"use client"
import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import FacilityPicker, { FacilityHit } from "../_components/FacilityPicker"
import Expressions, { Expr } from "./Expressions"
import Owners from "./Owners"
import FromUrl from "./FromUrl"

interface Link { palenque_id: number; facility_name: string; facility_slug: string; municipality: string; state: string; profile_mode: string
  maestro_name: string | null; expressions: string[] | null; source_url: string | null; link_level: string; link_verified_at: string | null; link_note: string | null }
interface Brand { id: number; brand_slug: string; brand_name: string; brand_type: string | null; website_url: string | null; facebook_url: string | null
  instagram_url: string | null; is_women_led: boolean | null; source_url: string | null; note: string | null; show_publicly: boolean; contact_email: string | null; contact_phone: string | null; links: Link[]; expressions: Expr[] }

const TYPES = [{ k: "", l: "(not set)" }, { k: "single_palenque", l: "One palenque" }, { k: "multi_village_bottler", l: "Bottles from several palenques" }, { k: "house", l: "House blend" }]
const LEVELS = [{ k: "lead", l: "Lead (hidden)" }, { k: "site", l: "Seen on their site" }, { k: "producer", l: "Confirmed with the producer" }, { k: "certificate", l: "Certificate seen" }]
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"

async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/admin/brands", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error || "Failed")
  return d
}

const STATES = ["Aguascalientes", "Durango", "Estado de México", "Guanajuato", "Guerrero", "Michoacán", "Morelos", "Oaxaca", "Puebla", "San Luis Potosí", "Tamaulipas", "Zacatecas"]

// For a palenque or distiller the brand names that is not in the registry yet: creates a basic, not-verified listing and picks it.
function NewPalenque({ onCreated, onError }: { onCreated: (f: FacilityHit) => void; onError: (m: string) => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [type, setType] = useState("palenque")
  const [state, setState] = useState("Oaxaca")
  const [muni, setMuni] = useState("")
  const [busy, setBusy] = useState(false)
  const [dups, setDups] = useState<{ id: number; name: string; municipality: string; state: string; slug: string }[]>([])
  async function create(force: boolean) {
    setBusy(true); onError("")
    try {
      const r = await fetch("/api/admin/brands", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "new_listing", name, facility_type: type, state, municipality: muni, force }) })
      const d = await r.json().catch(() => ({}))
      if (r.status === 409 && d?.duplicates?.length) { setDups(d.duplicates); return }
      if (!r.ok) { onError(d?.error || "Could not create the palenque"); return }
      onCreated(d.facility)
    } finally { setBusy(false) }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-xs text-amber-500 hover:underline">Not in the list? Create a new palenque</button>
  return (
    <div className="border border-[#2a2a2a] p-3 text-sm">
      <p className="text-xs text-stone-500 mb-2">Use the name the producer publishes (for example the distiller named on the brand’s About page) and the municipality where it is made, not where the brand has its shop. It is created as a basic profile, not verified.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Palenque or distiller name" />
        <select className={inp} value={type} onChange={e => setType(e.target.value)}><option value="palenque">Palenque</option><option value="fabrica">Fábrica</option><option value="vinata">Vinata</option></select>
        <select className={inp} value={state} onChange={e => setState(e.target.value)}>{STATES.map(x => <option key={x}>{x}</option>)}</select>
        <input className={inp} value={muni} onChange={e => setMuni(e.target.value)} placeholder="Municipality" />
      </div>
      {dups.length > 0 && <div className="mt-2 border border-amber-700 text-amber-400 text-xs p-2">Already in the registry: {dups.map(d => `${d.name} (${d.municipality}, ${d.state})`).join("; ")}. Search for it above, or <button type="button" disabled={busy} onClick={() => create(true)} className="underline">create anyway</button>.</div>}
      <div className="flex gap-3 mt-2 text-xs">
        <button type="button" disabled={busy || !name.trim() || !muni.trim()} onClick={() => create(false)} className="bg-amber-600 text-black px-3 py-1 disabled:opacity-40">{busy ? "Creating…" : "Create and select"}</button>
        <button type="button" onClick={() => { setOpen(false); setDups([]) }} className="text-stone-500">Cancel</button>
      </div>
    </div>
  )
}

function LinkForm({ brand, initial, onDone, onError }: { brand: Brand; initial?: { fac?: FacilityHit | null; maestro?: string; src?: string }; onDone: () => void; onError: (m: string) => void }) {
  const [fac, setFac] = useState<FacilityHit | null>(initial?.fac ?? null)
  const [maestro, setMaestro] = useState(initial?.maestro ?? "")
  const [expr, setExpr] = useState("")
  const [src, setSrc] = useState(initial?.src ?? "")
  const [level, setLevel] = useState("lead")
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  async function save() {
    if (!fac) return
    setBusy(true); onError("")
    try { await call({ action: "link", brand_id: brand.id, facility_id: fac.id, maestro_name: maestro, expressions: expr, source_url: src, link_level: level, link_note: note }); onDone() }
    catch (e: any) { onError(e.message) } finally { setBusy(false) }
  }
  return (
    <div className="border border-[#2a2a2a] p-3 mt-3 space-y-2">
      <p className="text-xs text-stone-500">Link {brand.brand_name} to a palenque. Links stay hidden from the public at “Lead” until you raise the level.</p>
      <FacilityPicker value={fac} onPick={setFac} />
      {!fac && <NewPalenque onCreated={setFac} onError={onError} />}
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={inp} value={maestro} onChange={e => setMaestro(e.target.value)} placeholder="Maestro / maestra" />
        <input className={inp} value={expr} onChange={e => setExpr(e.target.value)} placeholder="Expressions (separate with ;)" />
        <input className={inp} value={src} onChange={e => setSrc(e.target.value)} placeholder="Source URL (public page that shows this)" />
        <select className={inp} value={level} onChange={e => setLevel(e.target.value)}>{LEVELS.map(l => <option key={l.k} value={l.k}>{l.l}</option>)}</select>
      </div>
      <input className={inp} value={note} onChange={e => setNote(e.target.value)} placeholder="Private note (how you checked)" maxLength={300} />
      <button disabled={!fac || busy} onClick={save} className="bg-amber-600 text-black px-3 py-1 text-xs disabled:opacity-40">{busy ? "Saving…" : "Save link"}</button>
    </div>
  )
}

function LinkRow({ brand, l, onDone, onError }: { brand: Brand; l: Link; onDone: () => void; onError: (m: string) => void }) {
  const [level, setLevel] = useState(l.link_level)
  const [maestro, setMaestro] = useState(l.maestro_name || "")
  const [expr, setExpr] = useState((l.expressions || []).join("; "))
  const [src, setSrc] = useState(l.source_url || "")
  const [note, setNote] = useState(l.link_note || "")
  const dirty = level !== l.link_level || maestro !== (l.maestro_name || "") || expr !== (l.expressions || []).join("; ") || src !== (l.source_url || "") || note !== (l.link_note || "")
  async function save() { try { onError(""); await call({ action: "link", brand_id: brand.id, facility_id: l.palenque_id, maestro_name: maestro, expressions: expr, source_url: src, link_level: level, link_note: note }); onDone() } catch (e: any) { onError(e.message) } }
  async function setFull() {
    try {
      onError("")
      const r = await fetch("/api/admin/facility-profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facility_id: l.palenque_id, profile_mode: "full" }) })
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d?.error || "Could not change the profile") }
      onDone()
    } catch (e: any) { onError(e.message) }
  }
  async function unlink() { try { onError(""); await call({ action: "unlink", brand_id: brand.id, facility_id: l.palenque_id }); onDone() } catch (e: any) { onError(e.message) } }
  const [sure, setSure] = useState(false)
  return (
    <div className="border-t border-[#1f1f1f] py-3 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <a href={`/palenques/${l.facility_slug}`} target="_blank" rel="noopener noreferrer" className="text-stone-200 hover:text-amber-500">{l.facility_name} <span className="text-stone-500">· {l.municipality}, {l.state}</span></a>
        <span className={level === "lead" ? "text-stone-500 text-xs" : l.profile_mode === "basic" ? "text-amber-500 text-xs" : "text-green-500 text-xs"}>{level === "lead" ? "hidden: level is Lead" : l.profile_mode === "basic" ? "hidden: listing is a basic profile" : "public on the site"}</span>
      </div>
      {l.profile_mode === "basic" && (
        <p className="text-xs text-stone-500 mt-1">This listing is a <b>basic profile</b> (brands, contact info and story text are hidden). To show this brand, switch the listing to a full profile. <button onClick={setFull} className="text-amber-500 hover:underline">Show full profile</button></p>
      )}
      <div className="grid gap-2 sm:grid-cols-2 mt-2">
        <input className={inp} value={maestro} onChange={e => setMaestro(e.target.value)} placeholder="Maestro / maestra" />
        <input className={inp} value={expr} onChange={e => setExpr(e.target.value)} placeholder="Expressions (;)" />
        <input className={inp} value={src} onChange={e => setSrc(e.target.value)} placeholder="Source URL" />
        <select className={inp} value={level} onChange={e => setLevel(e.target.value)}>{LEVELS.map(x => <option key={x.k} value={x.k}>{x.l}</option>)}</select>
      </div>
      <input className={`${inp} mt-2`} value={note} onChange={e => setNote(e.target.value)} placeholder="Private note" maxLength={300} />
      <div className="flex gap-3 mt-2 text-xs">
        <button disabled={!dirty} onClick={save} className="border border-amber-600 text-amber-500 px-3 py-1 disabled:opacity-40">Save</button>
        {sure ? <button onClick={unlink} className="border border-red-700 text-red-400 px-3 py-1">Really remove link</button> : <button onClick={() => setSure(true)} className="text-stone-500 hover:text-red-400">Remove link</button>}
      </div>
    </div>
  )
}

function BrandCard({ b, all, open, setOpen, reload, onError, prefill, autoAdd }: { b: Brand; all: Brand[]; open: boolean; setOpen: (v: boolean) => void; reload: () => void; onError: (m: string) => void; prefill?: { fac: FacilityHit | null; maestro: string; src: string } | null; autoAdd: boolean }) {
  const [name, setName] = useState(b.brand_name)
  const [slug, setSlug] = useState(b.brand_slug)
  const [showPub, setShowPub] = useState(!!b.show_publicly)
  const [type, setType] = useState(b.brand_type || "")
  const [site, setSite] = useState(b.website_url || "")
  const [fb, setFb] = useState(b.facebook_url || "")
  const [ig, setIg] = useState(b.instagram_url || "")
  const [women, setWomen] = useState(!!b.is_women_led)
  const [note, setNote] = useState(b.note || "")
  const [cEmail, setCEmail] = useState(b.contact_email || "")
  const [cPhone, setCPhone] = useState(b.contact_phone || "")
  const [adding, setAdding] = useState(autoAdd)
  const [mergeInto, setMergeInto] = useState("")
  const [sure, setSure] = useState(false)
  const pub = b.links.filter(l => l.link_level !== "lead" && l.profile_mode !== "basic").length
  async function save() { try { onError(""); await call({ action: "update", id: b.id, brand_name: name, brand_slug: slug, brand_type: type, website_url: site, facebook_url: fb, instagram_url: ig, is_women_led: women, note, show_publicly: showPub, contact_email: cEmail, contact_phone: cPhone }); reload() } catch (e: any) { onError(e.message) } }
  async function merge() { try { onError(""); await call({ action: "merge", from_id: b.id, into_id: Number(mergeInto) }); reload() } catch (e: any) { onError(e.message) } }
  return (
    <div className="border border-[#2a2a2a] bg-[#0d0d0d] p-4">
      <button onClick={() => setOpen(!open)} className="w-full text-left flex flex-wrap justify-between gap-2">
        <span className="text-stone-100">{b.brand_name} <span className="text-stone-600 text-xs">/{b.brand_slug}</span></span>
        <span className="text-xs text-stone-500">{TYPES.find(t => t.k === (b.brand_type || ""))?.l} · {b.links.length} {b.links.length === 1 ? "link" : "links"} · {b.expressions.length} expr. · <span className={pub || b.show_publicly ? "text-green-500" : "text-stone-600"}>{pub ? `${pub} public` : b.show_publicly ? "public, no palenque" : "not public"}</span></span>
      </button>
      {open && (
        <div className="mt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input className={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Brand name" />
            <label className="text-xs text-stone-500">Web address: /marcas/<input className={`${inp} mt-1`} value={slug} onChange={e => setSlug(e.target.value)} /><span className="text-stone-600">Changing it breaks the old link.</span></label>
            <select className={inp} value={type} onChange={e => setType(e.target.value)}>{TYPES.map(t => <option key={t.k} value={t.k}>{t.l}</option>)}</select>
            <input className={inp} value={site} onChange={e => setSite(e.target.value)} placeholder="Website (https://…)" />
            <input className={inp} value={fb} onChange={e => setFb(e.target.value)} placeholder="Facebook URL" />
            <input className={inp} value={ig} onChange={e => setIg(e.target.value)} placeholder="Instagram URL" />
            <label className="text-xs text-stone-400 flex items-center gap-2"><input type="checkbox" checked={women} onChange={e => setWomen(e.target.checked)} /> Women-led</label>
            <label className="text-xs text-stone-400 flex items-start gap-2 sm:col-span-2"><input type="checkbox" className="mt-0.5" checked={showPub} onChange={e => setShowPub(e.target.checked)} /> <span>Show publicly even without a confirmed palenque. The page says “Productor aún no confirmado” and never appears on a palenque page. Its website and social links stay members-only.</span></label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 mt-2"><input className={inp} value={cEmail} onChange={e => setCEmail(e.target.value)} placeholder="Contact email (private, admin only)" /><input className={inp} value={cPhone} onChange={e => setCPhone(e.target.value)} placeholder="Contact phone / WhatsApp (private, admin only)" /></div>
          <input className={`${inp} mt-2`} value={note} onChange={e => setNote(e.target.value)} placeholder="Private note about this brand" maxLength={1000} />
          <button onClick={save} className="mt-2 border border-amber-600 text-amber-500 px-3 py-1 text-xs">Save brand</button>

          <p className="text-xs uppercase tracking-widest text-stone-600 mt-5">Palenques behind this brand</p>
          {b.links.length === 0 && <p className="text-stone-500 text-sm mt-1">None yet. A brand with no public link stays hidden unless “Show publicly” is ticked above.</p>}
          {b.links.map(l => <LinkRow key={`${l.palenque_id}${l.link_level}${l.maestro_name}${l.source_url}`} brand={b} l={l} onDone={reload} onError={onError} />)}
          {adding ? <LinkForm brand={b} initial={prefill ? { fac: prefill.fac, maestro: prefill.maestro, src: prefill.src } : undefined} onDone={() => { setAdding(false); reload() }} onError={onError} />
            : <button onClick={() => setAdding(true)} className="mt-3 text-xs border border-[#2a2a2a] text-stone-400 px-3 py-1 hover:border-amber-500 hover:text-amber-500">+ Link to a palenque</button>}

          <Expressions brandId={b.id} links={b.links.map(l => ({ palenque_id: l.palenque_id, facility_name: l.facility_name }))} items={b.expressions} reload={reload} onError={onError} />
          <Owners brandId={b.id} onError={onError} />

          <div className="mt-5 pt-3 border-t border-[#1f1f1f] flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <span>Same brand as another entry?</span>
            <select className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1" value={mergeInto} onChange={e => { setMergeInto(e.target.value); setSure(false) }}>
              <option value="">Merge into…</option>{all.filter(x => x.id !== b.id).map(x => <option key={x.id} value={x.id}>{x.brand_name}</option>)}
            </select>
            {mergeInto && (sure ? <button onClick={merge} className="border border-red-700 text-red-400 px-3 py-1">Really merge and delete “{b.brand_name}”</button> : <button onClick={() => setSure(true)} className="border border-[#2a2a2a] px-3 py-1 hover:border-red-700">Merge</button>)}
          </div>
        </div>
      )}
    </div>
  )
}

export default function BrandsAdminPage() {
  const sp = useSearchParams()
  const [items, setItems] = useState<Brand[]>([])
  const [q, setQ] = useState(sp.get("q") || "")
  const [only, setOnly] = useState("")
  const [error, setError] = useState("")
  const [open, setOpen] = useState<number | null>(null)
  const [newName, setNewName] = useState("")
  const [newType, setNewType] = useState("single_palenque")
  const [loading, setLoading] = useState(true)
  const facId = Number(sp.get("facility_id")) || null
  const prefill = facId ? { fac: { id: facId, slug: "", name: sp.get("facility_name") || `Listing ${facId}`, municipality: sp.get("municipality") || "", state: sp.get("state") || "" } as FacilityHit, maestro: sp.get("maestro") || "", src: sp.get("src") || "" } : null
  const [prefillFor, setPrefillFor] = useState<number | null>(null)

  const load = useCallback(() => {
    const qs = new URLSearchParams(); if (q.trim()) qs.set("q", q.trim()); if (only) qs.set("only", only)
    fetch(`/api/admin/brands?${qs}`).then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d?.error || "Could not load"); return d })
      .then((d: Brand[]) => { setItems(d); setLoading(false) }).catch(e => { setError(e.message); setLoading(false) })
  }, [q, only])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  async function create() {
    try { setError(""); const d = await call({ action: "create", brand_name: newName, brand_type: newType }); setNewName(""); setQ(""); setOpen(d.id); if (prefill) setPrefillFor(d.id); load() }
    catch (e: any) { setError(e.message) }
  }
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl text-stone-100 font-light">Brands</h1>
      <p className="text-stone-500 text-sm mt-1">Visitors search by brand. Each brand links to the palenque and maestro behind it. Only links above “Lead” on full-profile listings show on the site.</p>
      {prefill && <p className="mt-3 border border-amber-700 text-amber-400 text-sm p-2">Linking from a lead: pick or create the brand, then use “Link to a palenque”. {prefill.fac?.name} and the maestro are pre-filled.</p>}
      {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}
      <div className="flex flex-wrap gap-2 mt-4">
        <input className={`${inp} flex-1 min-w-[14rem]`} value={q} onChange={e => setQ(e.target.value)} placeholder="Search brand, maestro, palenque or municipality" />
        <select className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1 text-sm" value={only} onChange={e => setOnly(e.target.value)}>
          <option value="">All brands</option><option value="nolinks">No links yet</option><option value="hidden">Not public yet</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2 mt-3 items-center">
        <input className={`${inp} flex-1 min-w-[12rem]`} value={newName} onChange={e => setNewName(e.target.value)} placeholder="New brand name" />
        <select className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1 text-sm" value={newType} onChange={e => setNewType(e.target.value)}>{TYPES.filter(t => t.k).map(t => <option key={t.k} value={t.k}>{t.l}</option>)}</select>
        <button disabled={!newName.trim()} onClick={create} className="bg-amber-600 text-black px-3 py-1 text-sm disabled:opacity-40">Add brand</button>
      </div>
      <FromUrl onError={setError} onDone={id => { setQ(""); setOpen(id); load() }} />
      <div className="mt-5 space-y-2">
        {loading ? <p className="text-stone-500">Loading…</p> : items.length === 0 ? <p className="text-stone-500">No brands match.</p>
          : items.map(b => <BrandCard key={b.id} b={b} all={items} open={open === b.id} setOpen={v => setOpen(v ? b.id : null)} reload={load} onError={setError} prefill={prefill} autoAdd={prefillFor === b.id} />)}
      </div>
    </div>
  )
}
