"use client"
import { useCallback, useEffect, useState } from "react"

interface Ex { id: number; brand_id: number; name: string; species: string[] | null; age_min: number | null; age_max: number | null; abv: number | null; is_public: boolean; has_image: boolean }
interface Brand { id: number; brand_slug: string; brand_name: string; description_es: string | null; description_en: string | null; website_url: string | null; facebook_url: string | null; instagram_url: string | null; is_public: boolean; expressions: Ex[] }
interface Rq { id: number; brand_id: number; kind: string; payload: any; status: string; admin_note: string | null; created_at: string }

const css = `
.mm{background:#faf6ef;color:#2a2118;min-height:100vh;font-family:'Inter',system-ui,sans-serif;padding:6rem max(16px,env(safe-area-inset-right,0px)) 4rem max(16px,env(safe-area-inset-left,0px))}
.mm .w{max-width:46rem;margin:0 auto}.mm h1{font-family:Georgia,serif;font-size:1.9rem;margin:0 0 .3rem}.mm h2{font-family:Georgia,serif;font-size:1.25rem;margin:0}
.mm p{line-height:1.55}.mm .m{color:#6b5d4d;font-size:.9rem}.mm .c{background:#fff;border:1px solid #e3d9c8;padding:1rem;margin-top:1rem}
.mm label{display:block;font-size:.8rem;color:#6b5d4d;margin-top:.7rem}.mm input[type=text],.mm input[type=email],.mm input[type=number],.mm textarea{width:100%;box-sizing:border-box;border:1px solid #cfc3ae;padding:.5rem;font:inherit;background:#fff;color:#2a2118}
.mm button{background:#8a4b12;color:#fff;border:0;padding:.55rem 1rem;font:inherit;cursor:pointer;margin-top:.8rem}.mm button.s{background:transparent;color:#8a4b12;border:1px solid #8a4b12}.mm button:disabled{opacity:.5}
.mm .e{color:#a02020;font-size:.9rem}.mm .ok{color:#2b6a2b;font-size:.9rem}.mm .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.6rem}
.mm .x{border-top:1px solid #eee3d0;margin-top:.8rem;padding-top:.8rem}`

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  let scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  for (const q of [0.88, 0.78, 0.66, 0.5]) {
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    const g = c.getContext("2d")!; g.drawImage(bmp, 0, 0, c.width, c.height)
    let out: Blob | null = await new Promise(res => c.toBlob(res, "image/webp", q))
    if (!out || out.type !== "image/webp") { g.globalCompositeOperation = "destination-over"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); out = await new Promise(res => c.toBlob(res, "image/jpeg", q)) }
    if (out && out.size <= 800 * 1024) return out
    scale *= 0.85
  }
  throw new Error("That picture is too large. Try a smaller one.")
}

function Login() {
  const [email, setEmail] = useState(""), [hp, setHp] = useState(""), [state, setState] = useState<"idle" | "busy" | "sent" | "err">("idle"), [msg, setMsg] = useState("")
  async function go(e: React.FormEvent) {
    e.preventDefault(); setState("busy")
    const r = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, purpose: "owner", website: hp }) })
    if (r.ok) setState("sent"); else { setState("err"); setMsg((await r.json().catch(() => ({}))).error || "No se pudo enviar el enlace") }
  }
  if (state === "sent") return <div className="c"><p>Si ese correo está registrado como dueño de una marca, recibirás un enlace en unos segundos. Dura 15 minutos y sirve una sola vez.</p></div>
  return (
    <form className="c" onSubmit={go}>
      <p>Escribe el correo con el que te registramos como dueño de tu marca o palenque. Te enviaremos un enlace de acceso, sin contraseña.</p>
      <label htmlFor="em">Correo</label><input id="em" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
      <input type="text" name="website" value={hp} onChange={e => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
      <button disabled={state === "busy"}>{state === "busy" ? "Enviando…" : "Enviarme el enlace"}</button>
      {state === "err" && <p className="e">{msg}</p>}
      <p className="m">¿Tu marca aún no está registrada? Escríbenos a hola@3demayo.com.</p>
    </form>
  )
}

function BrandForm({ b, onSent }: { b: Brand; onSent: (m: string) => void }) {
  const [v, setV] = useState({ description_es: b.description_es || "", description_en: b.description_en || "", palenque_name: "", website_url: b.website_url || "", facebook_url: b.facebook_url || "", instagram_url: b.instagram_url || "" })
  const [err, setErr] = useState("")
  async function save() {
    setErr("")
    const r = await fetch("/api/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "brand_edit", brand_id: b.id, ...v }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "No se pudo enviar"); else onSent("Enviado. Lo revisaremos antes de publicarlo.")
  }
  const f = (k: keyof typeof v, l: string, ta = false) => <><label>{l}</label>{ta ? <textarea rows={4} maxLength={1500} value={v[k]} onChange={e => setV({ ...v, [k]: e.target.value })} /> : <input type="text" value={v[k]} placeholder={k === "palenque_name" ? "Ej. Palenque La Fábrica, Santiago Matatlán" : "https://"} onChange={e => setV({ ...v, [k]: e.target.value })} />}</>
  return <div className="x"><h2 style={{ fontSize: "1.05rem" }}>Datos de la marca</h2>
    {f("description_es", "Descripción (español)", true)}{f("description_en", "Description (English)", true)}
    {f("palenque_name", "¿En qué palenque se destila esta marca? (nombre y lugar)")}<p className="m">Lo comparamos con el palenque en nuestro registro. Si no lo conocemos, lo revisamos contigo antes de publicarlo.</p>{f("website_url", "Sitio web")}{f("facebook_url", "Facebook")}{f("instagram_url", "Instagram")}
    <button onClick={save}>Enviar cambios para revisión</button>{err && <p className="e">{err}</p>}</div>
}

function ExprForm({ b, e, onSent }: { b: Brand; e: Ex | null; onSent: (m: string) => void }) {
  const [v, setV] = useState({ name: e?.name || "", species: (e?.species || []).join(", "), age_min: e?.age_min ?? "", age_max: e?.age_max ?? "", abv: e?.abv ?? "" })
  const [file, setFile] = useState<File | null>(null), [alt, setAlt] = useState(e ? e.name : ""), [rights, setRights] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false)
  async function save(remove = false) {
    setErr("")
    const r = await fetch("/api/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "expression_edit", brand_id: b.id, expression_id: e?.id ?? null, remove, ...v }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "No se pudo enviar"); else onSent(remove ? "Solicitud de eliminación enviada." : "Enviado. Lo revisaremos antes de publicarlo.")
  }
  async function photo() {
    if (!e || !file) return; setBusy(true); setErr("")
    try {
      const blob = await shrink(file); const fd = new FormData()
      fd.set("brand_id", String(b.id)); fd.set("expression_id", String(e.id)); fd.set("alt", alt); fd.set("rights", rights ? "yes" : "no"); fd.set("file", new File([blob], "foto", { type: blob.type }))
      const r = await fetch("/api/owner/image", { method: "POST", body: fd }); const d = await r.json().catch(() => ({}))
      if (!r.ok) setErr(d?.error || "No se pudo subir"); else { setFile(null); onSent("Foto enviada. La revisaremos antes de publicarla.") }
    } catch (x: any) { setErr(x.message) } finally { setBusy(false) }
  }
  return <div className="x">
    <strong>{e ? e.name : "Nueva expresión"}</strong> {e?.has_image && <span className="m">(ya tiene foto)</span>}
    <label>Nombre de la expresión</label><input type="text" maxLength={120} value={v.name} onChange={x => setV({ ...v, name: x.target.value })} />
    <label>Especie(s) de agave, separadas por coma</label><input type="text" value={v.species} placeholder="espadín, tobalá" onChange={x => setV({ ...v, species: x.target.value })} />
    <div className="g"><div><label>Edad mín. (años)</label><input type="number" min={0} max={60} value={v.age_min} onChange={x => setV({ ...v, age_min: x.target.value })} /></div>
      <div><label>Edad máx. (años)</label><input type="number" min={0} max={60} value={v.age_max} onChange={x => setV({ ...v, age_max: x.target.value })} /></div>
      <div><label>% alc. vol.</label><input type="number" step="0.1" min={20} max={70} value={v.abv} onChange={x => setV({ ...v, abv: x.target.value })} /></div></div>
    <button onClick={() => save()}>{e ? "Enviar cambios" : "Proponer esta expresión"}</button>{e && <> <button className="s" onClick={() => save(true)}>Pedir eliminarla</button></>}
    {e && <div className="x"><label>Foto de la botella (JPG, PNG o WebP)</label><input type="file" accept="image/jpeg,image/png,image/webp" onChange={x => setFile(x.target.files?.[0] || null)} />
      <label>Descripción corta de la foto (para accesibilidad)</label><input type="text" maxLength={200} value={alt} onChange={x => setAlt(x.target.value)} />
      <label style={{ color: "#2a2118" }}><input type="checkbox" checked={rights} onChange={x => setRights(x.target.checked)} /> Declaro que soy dueño de esta foto o tengo permiso para compartirla, y autorizo a 3deMayo a mostrarla en la página de esta marca.</label>
      <button disabled={!file || !rights || !alt || busy} onClick={photo}>{busy ? "Subiendo…" : "Enviar foto para revisión"}</button></div>}
    {err && <p className="e">{err}</p>}</div>
}

export default function MiMarca() {
  const [data, setData] = useState<{ email: string; brands: Brand[]; requests: Rq[]; has_palenques?: boolean } | null>(null), [state, setState] = useState<"load" | "out" | "in">("load"), [msg, setMsg] = useState(""), [open, setOpen] = useState<string>("")
  const load = useCallback(async () => {
    const r = await fetch("/api/owner", { cache: "no-store" })
    if (r.status === 401) { setState("out"); return }
    if (r.ok) { const d = await r.json(); if (d.brands.length === 0 && d.has_palenques) { window.location.replace("/mi-palenque"); return } setData(d); setState("in") } else setState("out")
  }, [])
  useEffect(() => { load() }, [load])
  const sent = (m: string) => { setMsg(m); setOpen(""); load() }
  async function out() { await fetch("/api/owner", { method: "DELETE" }); setData(null); setState("out") }
  const ST: Record<string, string> = { pending: "en revisión", approved: "publicado", rejected: "no aprobado", withdrawn: "reemplazado" }
  return (
    <div className="mm"><style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="w">
        <h1>Mi marca</h1><p className="m">Administra cómo aparece tu marca en 3deMayo. Todo cambio se revisa antes de publicarse.</p>
        {state === "load" && <p className="m">Cargando…</p>}
        {state === "out" && <Login />}
        {state === "in" && data && <>
          <p className="m">{data.email} · <a href="#" onClick={e => { e.preventDefault(); out() }}>Cerrar sesión</a></p>
          {msg && <p className="ok">{msg}</p>}
          {data.brands.length === 0 && <p>Este correo ya no tiene marcas asignadas.</p>}
          {data.has_palenques && <p className="m"><a href="/mi-palenque">Administrar mi palenque →</a></p>}
          {data.brands.map(b => (
            <div className="c" key={b.id}>
              <h2>{b.brand_name}</h2>
              <p className="m">{b.is_public ? <a href={`/marcas/${b.brand_slug}`} target="_blank" rel="noopener noreferrer">Ver página pública ↗</a> : "Tu página aún no es pública."}</p>
              <button className="s" onClick={() => setOpen(open === `b${b.id}` ? "" : `b${b.id}`)}>Editar datos de la marca</button>
              {open === `b${b.id}` && <BrandForm b={b} onSent={sent} />}
              <div className="x"><h2 style={{ fontSize: "1.05rem" }}>Expresiones</h2>
                {b.expressions.length === 0 && <p className="m">Aún no hay expresiones.</p>}
                {b.expressions.map(e => <div key={e.id}><button className="s" onClick={() => setOpen(open === `e${e.id}` ? "" : `e${e.id}`)}>{e.name}</button>{open === `e${e.id}` && <ExprForm b={b} e={e} onSent={sent} />}</div>)}
                <div><button className="s" onClick={() => setOpen(open === `n${b.id}` ? "" : `n${b.id}`)}>+ Agregar expresión</button>{open === `n${b.id}` && <ExprForm b={b} e={null} onSent={sent} />}</div>
              </div>
              {data.requests.filter(r => r.brand_id === b.id).length > 0 && <div className="x"><h2 style={{ fontSize: "1.05rem" }}>Tus envíos</h2>
                {data.requests.filter(r => r.brand_id === b.id).slice(0, 10).map(r => <p className="m" key={r.id}>{new Date(r.created_at).toISOString().slice(0, 10)} · {r.kind === "brand" ? "datos de la marca" : r.kind === "image" ? "foto" : `expresión ${r.payload?.name || ""}`} · {ST[r.status] || r.status}{r.admin_note ? ` — ${r.admin_note}` : ""}
                  {r.status === "pending" && <> · <a href="#" onClick={async e => { e.preventDefault(); await fetch("/api/owner", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw", brand_id: b.id, request_id: r.id }) }); load() }}>retirar</a></>}</p>)}</div>}
            </div>
          ))}
        </>}
      </div>
    </div>
  )
}
