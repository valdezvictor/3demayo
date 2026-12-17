"use client"
import { useState } from "react"

export interface Expr { id: number; brand_id: number; name: string; species: string[] | null; age_min: number | null; age_max: number | null; abv: number | null
  palenque_id: number | null; source_url: string | null; sort_order: number; is_public: boolean
  image_file: string | null; image_alt: string | null; image_permission_by: string | null; image_permission_on: string | null; image_permission_note: string | null }
export interface LinkLite { palenque_id: number; facility_name: string }

const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"

async function post(body: Record<string, unknown>) {
  const r = await fetch("/api/admin/brands", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error || "Failed")
  return d
}

// Shrinks the picture in the browser (max 1400 px, under ~800 KB) and drops camera data (location etc.) by redrawing it.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  let scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  for (const q of [0.88, 0.78, 0.66, 0.5]) {
    const c = document.createElement("canvas")
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    const g = c.getContext("2d")!
    g.drawImage(bmp, 0, 0, c.width, c.height)
    const blob: Blob | null = await new Promise(res => c.toBlob(res, "image/webp", q))
    let out = blob
    if (!out || out.type !== "image/webp") { // very old browser: JPEG on white
      g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height)
      out = await new Promise(res => c.toBlob(res, "image/jpeg", q))
    }
    if (out && out.size <= 800 * 1024) return out
    scale *= 0.85
  }
  throw new Error("Could not shrink that image enough. Try a smaller picture.")
}

function ImageBox({ e, onDone, onError }: { e: Expr; onDone: () => void; onError: (m: string) => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [by, setBy] = useState(e.image_permission_by || "")
  const [on, setOn] = useState(e.image_permission_on || "")
  const [note, setNote] = useState(e.image_permission_note || "")
  const [alt, setAlt] = useState(e.image_alt || e.name)
  const [busy, setBusy] = useState(false)
  async function upload() {
    if (!file) return
    setBusy(true); onError("")
    try {
      const blob = await shrink(file)
      const fd = new FormData()
      fd.set("expression_id", String(e.id)); fd.set("file", new File([blob], "bottle", { type: blob.type }))
      fd.set("permission_by", by); fd.set("permission_on", on); fd.set("permission_note", note); fd.set("alt", alt)
      const r = await fetch("/api/admin/brands/expression-image", { method: "POST", body: fd })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d?.error || "Upload failed")
      setFile(null); onDone()
    } catch (x: any) { onError(x.message) } finally { setBusy(false) }
  }
  async function remove() { try { onError(""); await post({ action: "expr_image_remove", id: e.id }); onDone() } catch (x: any) { onError(x.message) } }
  return (
    <div className="mt-2 border border-[#222] p-2 text-xs">
      {e.image_file && (
        <div className="flex gap-3 items-start mb-2">
          <img src={`/media/brands/${e.image_file}`} alt={e.image_alt || ""} className="w-20 h-24 object-contain bg-black" />
          <div className="text-stone-400">Image on file. Permission: {e.image_permission_by}, {e.image_permission_on}.{e.image_permission_note ? ` (${e.image_permission_note})` : ""}
            <div><button onClick={remove} className="text-stone-500 hover:text-red-400 mt-1">Remove image</button></div></div>
        </div>
      )}
      <p className="text-stone-500">{e.image_file ? "Replace the image" : "Add a bottle image"}: only a photo the brand owner has allowed us to publish. Permission details are saved privately; the page credits the brand.</p>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={ev => setFile(ev.target.files?.[0] || null)} className="mt-2 text-stone-400" />
      <div className="grid gap-2 sm:grid-cols-2 mt-2">
        <input className={inp} value={by} onChange={ev => setBy(ev.target.value)} placeholder="Who gave permission (name or company)" />
        <input className={inp} value={on} onChange={ev => setOn(ev.target.value)} placeholder="Date of permission (2026-12-16)" />
        <input className={inp} value={note} onChange={ev => setNote(ev.target.value)} placeholder="Where it is: email date, WhatsApp, etc." />
        <input className={inp} value={alt} onChange={ev => setAlt(ev.target.value)} placeholder="Describe the photo (alt text)" />
      </div>
      <button disabled={!file || !by.trim() || !on.trim() || !alt.trim() || busy} onClick={upload} className="mt-2 border border-amber-600 text-amber-500 px-3 py-1 disabled:opacity-40">{busy ? "Uploading…" : "Upload image"}</button>
    </div>
  )
}

function Row({ brandId, links, e, onDone, onError }: { brandId: number; links: LinkLite[]; e: Expr | null; onDone: () => void; onError: (m: string) => void }) {
  const [name, setName] = useState(e?.name || "")
  const [species, setSpecies] = useState((e?.species || []).join("; "))
  const [amin, setAmin] = useState(e?.age_min != null ? String(e.age_min) : "")
  const [amax, setAmax] = useState(e?.age_max != null ? String(e.age_max) : "")
  const [abv, setAbv] = useState(e?.abv != null ? String(e.abv) : "")
  const [pal, setPal] = useState(e?.palenque_id ? String(e.palenque_id) : "")
  const [src, setSrc] = useState(e?.source_url || "")
  const [pub, setPub] = useState(e ? e.is_public : true)
  const [sure, setSure] = useState(false)
  async function save() {
    try { onError(""); await post({ action: "expr_save", id: e?.id, brand_id: brandId, name, species, age_min: amin, age_max: amax, abv, palenque_id: pal, source_url: src, is_public: pub }); if (!e) { setName(""); setSpecies(""); setAmin(""); setAmax(""); setAbv(""); setPal(""); setSrc("") } onDone() }
    catch (x: any) { onError(x.message) }
  }
  async function del() { try { onError(""); await post({ action: "expr_delete", id: e!.id }); onDone() } catch (x: any) { onError(x.message) } }
  return (
    <div className="border-t border-[#1f1f1f] py-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <input className={inp} value={name} onChange={ev => setName(ev.target.value)} placeholder="Expression (e.g. Espadín)" />
        <input className={inp} value={species} onChange={ev => setSpecies(ev.target.value)} placeholder="Species (espadin; cupreata)" />
        <select className={inp} value={pal} onChange={ev => setPal(ev.target.value)}><option value="">Palenque (optional)</option>{links.map(l => <option key={l.palenque_id} value={l.palenque_id}>{l.facility_name}</option>)}</select>
        <input className={inp} value={amin} onChange={ev => setAmin(ev.target.value)} placeholder="Agave age, min years" inputMode="numeric" />
        <input className={inp} value={amax} onChange={ev => setAmax(ev.target.value)} placeholder="Agave age, max years" inputMode="numeric" />
        <input className={inp} value={abv} onChange={ev => setAbv(ev.target.value)} placeholder="ABV % (e.g. 43)" inputMode="decimal" />
      </div>
      <input className={`${inp} mt-2`} value={src} onChange={ev => setSrc(ev.target.value)} placeholder="Source URL (the product page)" />
      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
        <label className="text-stone-400 flex items-center gap-1"><input type="checkbox" checked={pub} onChange={ev => setPub(ev.target.checked)} /> Show on the site</label>
        <button disabled={!name.trim()} onClick={save} className="border border-amber-600 text-amber-500 px-3 py-1 disabled:opacity-40">{e ? "Save" : "Add expression"}</button>
        {e && (sure ? <button onClick={del} className="border border-red-700 text-red-400 px-3 py-1">Really delete</button> : <button onClick={() => setSure(true)} className="text-stone-500 hover:text-red-400">Delete</button>)}
      </div>
      {e && <ImageBox e={e} onDone={onDone} onError={onError} />}
    </div>
  )
}

export default function Expressions({ brandId, links, items, reload, onError }: { brandId: number; links: LinkLite[]; items: Expr[]; reload: () => void; onError: (m: string) => void }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-stone-600 mt-5">Expressions (bottlings)</p>
      {items.length === 0 && <p className="text-stone-500 text-sm mt-1">None yet. Add one for each bottle the brand sells.</p>}
      {items.map(e => <Row key={`${e.id}-${e.image_file}`} brandId={brandId} links={links} e={e} onDone={reload} onError={onError} />)}
      <Row brandId={brandId} links={links} e={null} onDone={reload} onError={onError} />
    </div>
  )
}
