"use client"
import { useState } from "react"

interface Prop {
  site: string; pages: string[]; model: string; dropped: string[]
  existing_brand: { id: number; brand_name: string; brand_slug: string } | null
  candidates: { id: number; name: string; municipality: string; state: string }[]
  brand: { name: string; quote: string; source_url: string } | null
  brand_type: string | null
  palenque: { name: string; municipality: string; state: string; maestro: string; quote: string; source_url: string } | null
  facebook: { value: string } | null; instagram: { value: string } | null
  expressions: { name: string; species: string[]; age_min: number | null; age_max: number | null; abv: number | null; quote: string; source_url: string }[]
}
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"
const TYPES = [{ k: "single_palenque", l: "One palenque" }, { k: "multi_village_bottler", l: "Bottles from several palenques" }, { k: "house", l: "House blend" }]

async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/admin/brands", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error || "Failed")
  return d
}

export default function FromUrl({ onDone, onError }: { onDone: (brandId: number) => void; onError: (m: string) => void }) {
  const [url, setUrl] = useState("")
  const [busy, setBusy] = useState(false)
  const [p, setP] = useState<Prop | null>(null)
  const [name, setName] = useState(""), [type, setType] = useState("single_palenque")
  const [fb, setFb] = useState(""), [ig, setIg] = useState("")
  const [pal, setPal] = useState<string>("none") // none | new | existing:<id>
  const [pName, setPName] = useState(""), [pMuni, setPMuni] = useState(""), [pState, setPState] = useState(""), [maestro, setMaestro] = useState("")
  const [level, setLevel] = useState("site")
  const [pick, setPick] = useState<boolean[]>([])
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState("")

  async function read() {
    setBusy(true); onError(""); setP(null); setDone("")
    try {
      const r = await fetch("/api/admin/brands/from-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d?.error || "Could not read that site")
      const x = d as Prop
      setP(x); setName(x.brand?.name || ""); setType(x.brand_type || (x.palenque ? "single_palenque" : "single_palenque"))
      setFb(x.facebook?.value || ""); setIg(x.instagram?.value || "")
      setPName(x.palenque?.name || ""); setPMuni(x.palenque?.municipality || ""); setPState(x.palenque?.state || ""); setMaestro(x.palenque?.maestro || "")
      setPal(!x.palenque ? "none" : x.candidates.length ? `existing:${x.candidates[0].id}` : "new")
      setLevel(x.palenque ? "site" : "lead"); setPick(x.expressions.map(() => true))
    } catch (e: any) { onError(e.message) } finally { setBusy(false) }
  }

  async function save() {
    if (!p) return
    setSaving(true); onError("")
    const step: string[] = []
    try {
      let brandId = p.existing_brand?.id
      if (!brandId) { const c = await call({ action: "create", brand_name: name, brand_type: type, website_url: p.site }); brandId = c.id; step.push("brand created") }
      else step.push("existing brand reused")
      await call({ action: "update", id: brandId, website_url: p.site, source_url: p.site, facebook_url: fb || null, instagram_url: ig || null, brand_type: type })
      let facId: number | null = null
      if (pal.startsWith("existing:")) facId = Number(pal.slice(9))
      else if (pal === "new") {
        const n = await call({ action: "new_listing", name: pName, state: pState, municipality: pMuni, facility_type: "palenque" })
        facId = n.facility.id; step.push("palenque listing created (basic profile)")
      }
      if (facId) {
        await call({ action: "link", brand_id: brandId, facility_id: facId, maestro_name: maestro || null, source_url: p.palenque?.source_url || p.site, link_level: level, expressions: p.expressions.filter((_, i) => pick[i]).map(e => e.name), link_note: "Read from the brand's own website; quote checked against the page." })
        step.push("linked")
      }
      for (let i = 0; i < p.expressions.length; i++) {
        if (!pick[i]) continue
        const e = p.expressions[i]
        try { await call({ action: "expr_save", brand_id: brandId, name: e.name, species: e.species, age_min: e.age_min, age_max: e.age_max, abv: e.abv, palenque_id: facId, source_url: e.source_url, is_public: true, sort_order: i }) }
        catch (err: any) { if (!/already has an expression/.test(err.message)) throw err }
      }
      setDone(`Saved: ${step.join(", ")}, ${pick.filter(Boolean).length} expression(s). Opening the brand.`)
      setP(null); setUrl(""); onDone(brandId!)
    } catch (e: any) { onError(`${e.message}${step.length ? ` (done so far: ${step.join(", ")}; fix the problem and press Save again, nothing is duplicated)` : ""}`) }
    finally { setSaving(false) }
  }

  return (
    <div className="mt-4 border border-[#2a2a2a] p-3">
      <p className="text-stone-300 text-sm">Fill a brand from its website</p>
      <p className="text-stone-500 text-xs mt-1">Paste the brand’s own site. The AI reads its home, product and story pages and proposes the brand, palenque, maestro and expressions. Anything it cannot quote from the pages is left out. Nothing is saved until you press Save.</p>
      <div className="flex gap-2 mt-2">
        <input className={inp} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://lopezrealmezcal.com/en/" onKeyDown={e => { if (e.key === "Enter" && url.trim() && !busy) read() }} />
        <button disabled={busy || !url.trim()} onClick={read} className="bg-amber-600 text-black px-3 py-1 text-sm disabled:opacity-40 whitespace-nowrap">{busy ? "Reading… (up to a minute)" : "Read site"}</button>
      </div>
      {done && <p className="text-green-400 text-sm mt-2">{done}</p>}
      {p && (
        <div className="mt-3 space-y-3 text-sm">
          <p className="text-stone-500 text-xs">Read {p.pages.length} page(s) with {p.model}. {p.dropped.length > 0 && <>Left out (no proof on the pages): {p.dropped.join("; ")}.</>}</p>
          {p.existing_brand && <p className="border border-amber-700 text-amber-400 text-xs p-2">A brand called “{p.existing_brand.brand_name}” already exists. Saving will add the links and expressions to it and will not create a second one.</p>}
          <div className="grid sm:grid-cols-2 gap-2">
            <label className="text-xs text-stone-500">Brand name<input className={inp} value={name} onChange={e => setName(e.target.value)} /></label>
            <label className="text-xs text-stone-500">Type<select className={inp} value={type} onChange={e => setType(e.target.value)}>{TYPES.map(t => <option key={t.k} value={t.k}>{t.l}</option>)}</select></label>
            <label className="text-xs text-stone-500">Facebook<input className={inp} value={fb} onChange={e => setFb(e.target.value)} placeholder="not found" /></label>
            <label className="text-xs text-stone-500">Instagram<input className={inp} value={ig} onChange={e => setIg(e.target.value)} placeholder="not found" /></label>
          </div>
          {p.brand && <p className="text-stone-600 text-xs">Name quote: “{p.brand.quote}”</p>}

          <div className="border border-[#2a2a2a] p-2">
            <p className="text-stone-300">Palenque (where it is distilled)</p>
            {p.palenque ? <p className="text-stone-600 text-xs mt-1">Site says: “{p.palenque.quote}”</p> : <p className="text-stone-500 text-xs mt-1">The site does not say where it is made. Link it later when a source names the palenque.</p>}
            <div className="mt-2 space-y-1">
              {p.candidates.map(c => <label key={c.id} className="flex gap-2 text-stone-300"><input type="radio" checked={pal === `existing:${c.id}`} onChange={() => setPal(`existing:${c.id}`)} /> Already in the registry: {c.name} <span className="text-stone-500">· {c.municipality}, {c.state}</span></label>)}
              {p.palenque && <label className="flex gap-2 text-stone-300"><input type="radio" checked={pal === "new"} onChange={() => setPal("new")} /> Create a new palenque (basic profile, not verified)</label>}
              <label className="flex gap-2 text-stone-300"><input type="radio" checked={pal === "none"} onChange={() => setPal("none")} /> Do not link a palenque now</label>
            </div>
            {pal === "new" && (
              <div className="grid sm:grid-cols-3 gap-2 mt-2">
                <label className="text-xs text-stone-500">Palenque name<input className={inp} value={pName} onChange={e => setPName(e.target.value)} /></label>
                <label className="text-xs text-stone-500">Municipality (where it is made)<input className={inp} value={pMuni} onChange={e => setPMuni(e.target.value)} /></label>
                <label className="text-xs text-stone-500">State<input className={inp} value={pState} onChange={e => setPState(e.target.value)} /></label>
              </div>
            )}
            {pal !== "none" && (
              <div className="grid sm:grid-cols-2 gap-2 mt-2">
                <label className="text-xs text-stone-500">Maestro/a (only if the site names them as such)<input className={inp} value={maestro} onChange={e => setMaestro(e.target.value)} placeholder="not published" /></label>
                <label className="text-xs text-stone-500">Link level<select className={inp} value={level} onChange={e => setLevel(e.target.value)}><option value="lead">Lead (hidden)</option><option value="site">Seen on their site</option></select></label>
              </div>
            )}
          </div>

          <div className="border border-[#2a2a2a] p-2">
            <p className="text-stone-300">Expressions found ({p.expressions.length})</p>
            {p.expressions.length === 0 && <p className="text-stone-500 text-xs mt-1">None found with a quote on the pages. Add them by hand on the brand.</p>}
            {p.expressions.map((e, i) => (
              <label key={e.name} className="flex gap-2 items-start mt-1 text-stone-300">
                <input type="checkbox" className="mt-1" checked={!!pick[i]} onChange={ev => setPick(pick.map((v, j) => (j === i ? ev.target.checked : v)))} />
                <span>{e.name}{e.species.length > 0 && <span className="text-stone-500"> · {e.species.join(", ")}</span>}{(e.age_min !== null || e.age_max !== null) && <span className="text-stone-500"> · {e.age_min ?? "?"}{e.age_max !== null && e.age_max !== e.age_min ? `–${e.age_max}` : ""} yrs</span>}{e.abv !== null && <span className="text-stone-500"> · {e.abv}% ABV</span>}
                  <span className="block text-stone-600 text-xs">“{e.quote.slice(0, 160)}”</span></span>
              </label>
            ))}
          </div>
          <p className="text-stone-500 text-xs">No bottle photos are copied. Add an image on the brand only after the brand owner gives permission.</p>
          <button disabled={saving || !name.trim() || (pal === "new" && !(pName.trim() && pMuni.trim() && pState.trim()))} onClick={save} className="bg-amber-600 text-black px-4 py-1.5 text-sm disabled:opacity-40">{saving ? "Saving…" : "Save brand"}</button>
        </div>
      )}
    </div>
  )
}
