"use client"
import { useCallback, useEffect, useState } from "react"

interface Pal { id: number; slug: string; name: string; municipality: string; state: string; highlight_es: string | null; highlight_en: string | null; website: string | null; phone: string | null; agave_species: string[] | null; profile_mode: string }
interface Rq { id: number; facility_id: number; payload: any; status: string; admin_note: string | null; created_at: string }

const css = `
.mm{background:#faf6ef;color:#2a2118;min-height:100vh;font-family:'Inter',system-ui,sans-serif;padding:6rem max(16px,env(safe-area-inset-right,0px)) 4rem max(16px,env(safe-area-inset-left,0px))}
.mm .w{max-width:46rem;margin:0 auto}.mm h1{font-family:Georgia,serif;font-size:1.9rem;margin:0 0 .3rem}.mm h2{font-family:Georgia,serif;font-size:1.25rem;margin:0}
.mm p{line-height:1.55}.mm .m{color:#6b5d4d;font-size:.9rem}.mm .c{background:#fff;border:1px solid #e3d9c8;padding:1rem;margin-top:1rem}
.mm label{display:block;font-size:.8rem;color:#6b5d4d;margin-top:.7rem}.mm input[type=text],.mm input[type=email],.mm input[type=number],.mm textarea{width:100%;box-sizing:border-box;border:1px solid #cfc3ae;padding:.5rem;font:inherit;background:#fff;color:#2a2118}
.mm button{background:#8a4b12;color:#fff;border:0;padding:.55rem 1rem;font:inherit;cursor:pointer;margin-top:.8rem}.mm button.s{background:transparent;color:#8a4b12;border:1px solid #8a4b12}.mm button:disabled{opacity:.5}
.mm .e{color:#a02020;font-size:.9rem}.mm .ok{color:#2b6a2b;font-size:.9rem}.mm .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.6rem}
.mm .x{border-top:1px solid #eee3d0;margin-top:.8rem;padding-top:.8rem}`

function Login() {
  const [email, setEmail] = useState(""), [hp, setHp] = useState(""), [state, setState] = useState<"idle" | "busy" | "sent" | "err">("idle"), [msg, setMsg] = useState("")
  async function go(e: React.FormEvent) {
    e.preventDefault(); setState("busy")
    const r = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, purpose: "owner", website: hp }) })
    if (r.ok) setState("sent"); else { setState("err"); setMsg((await r.json().catch(() => ({}))).error || "No se pudo enviar el enlace") }
  }
  if (state === "sent") return <div className="c"><p>Si ese correo está registrado como dueño de un palenque, recibirás un enlace en unos segundos. Dura 15 minutos y sirve una sola vez. Revisa también Promociones o Spam.</p></div>
  return (
    <form className="c" onSubmit={go}>
      <p>Escribe el correo con el que te registramos como dueño de tu palenque. Te enviaremos un enlace de acceso, sin contraseña.</p>
      <label htmlFor="em">Correo</label><input id="em" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
      <input type="text" name="website" value={hp} onChange={e => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
      <button disabled={state === "busy"}>{state === "busy" ? "Enviando…" : "Enviarme el enlace"}</button>
      {state === "err" && <p className="e">{msg}</p>}
      <p className="m">¿Aún no reclamas tu palenque? Abre la página de tu palenque y usa “¿Es tu palenque?”, o escríbenos a hola@3demayo.com.</p>
    </form>
  )
}

function PalForm({ p, onSent }: { p: Pal; onSent: (m: string) => void }) {
  const [v, setV] = useState({ highlight_es: p.highlight_es || "", highlight_en: p.highlight_en || "", website: p.website || "", phone: p.phone || "", agave_species: (p.agave_species || []).join(", ") })
  const [err, setErr] = useState("")
  async function save() {
    setErr("")
    const r = await fetch("/api/owner/palenque", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "edit", facility_id: p.id, ...v }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) setErr(d?.error || "No se pudo enviar"); else onSent("Enviado. Lo revisaremos antes de publicarlo.")
  }
  const f = (k: keyof typeof v, l: string, ta = false, ph = "") => <><label>{l}</label>{ta ? <textarea rows={4} maxLength={1200} value={v[k]} onChange={e => setV({ ...v, [k]: e.target.value })} /> : <input type="text" value={v[k]} placeholder={ph} onChange={e => setV({ ...v, [k]: e.target.value })} />}</>
  return <div className="x"><h2 style={{ fontSize: "1.05rem" }}>Datos del palenque</h2>
    {f("highlight_es", "Descripción corta (español)", true)}{f("highlight_en", "Short description (English)", true)}
    {f("agave_species", "Agaves que trabajan, separados por coma", false, "espadín, tobalá")}
    {f("website", "Sitio web", false, "https://")}{f("phone", "Teléfono público (opcional)", false, "+52 …")}
    <p className="m">El teléfono, si lo escribes, se muestra en tu página pública. El sitio web solo lo ven los miembros registrados.</p>
    <button onClick={save}>Enviar cambios para revisión</button>{err && <p className="e">{err}</p>}</div>
}

export default function MiPalenque() {
  const [data, setData] = useState<{ email: string; palenques: Pal[]; requests: Rq[]; has_brands: boolean } | null>(null), [state, setState] = useState<"load" | "out" | "in">("load"), [msg, setMsg] = useState(""), [open, setOpen] = useState("")
  const load = useCallback(async () => {
    const r = await fetch("/api/owner/palenque", { cache: "no-store" })
    if (r.status === 401) { setState("out"); return }
    if (r.ok) { setData(await r.json()); setState("in") } else setState("out")
  }, [])
  useEffect(() => { load() }, [load])
  const sent = (m: string) => { setMsg(m); setOpen(""); load() }
  async function out() { await fetch("/api/owner", { method: "DELETE" }); setData(null); setState("out") }
  const ST: Record<string, string> = { pending: "en revisión", approved: "publicado", rejected: "no aprobado", withdrawn: "reemplazado" }
  return (
    <div className="mm"><style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="w">
        <h1>Mi palenque</h1><p className="m">Administra cómo aparece tu palenque en 3deMayo. Todo cambio se revisa antes de publicarse.</p>
        {state === "load" && <p className="m">Cargando…</p>}
        {state === "out" && <Login />}
        {state === "in" && data && <>
          <p className="m">{data.email} · <a href="#" onClick={e => { e.preventDefault(); out() }}>Cerrar sesión</a></p>
          {msg && <p className="ok">{msg}</p>}
          {data.palenques.length === 0 && <p>Este correo ya no tiene palenques asignados.</p>}
          {data.has_brands && <p className="m"><a href="/mi-marca">Administrar mi marca →</a></p>}
          {data.palenques.map(p => (
            <div className="c" key={p.id}>
              <h2>{p.name}</h2>
              <p className="m">{p.municipality}, {p.state} · <a href={`/palenques/${p.slug}`} target="_blank" rel="noopener noreferrer">Ver página pública ↗</a></p>
              <button className="s" onClick={() => setOpen(open === `p${p.id}` ? "" : `p${p.id}`)}>Editar datos del palenque</button>
              {open === `p${p.id}` && <PalForm p={p} onSent={sent} />}
              {data.requests.filter(r => r.facility_id === p.id).length > 0 && <div className="x"><h2 style={{ fontSize: "1.05rem" }}>Tus envíos</h2>
                {data.requests.filter(r => r.facility_id === p.id).slice(0, 10).map(r => <p className="m" key={r.id}>{new Date(r.created_at).toISOString().slice(0, 10)} · datos del palenque · {ST[r.status] || r.status}{r.admin_note ? ` · ${r.admin_note}` : ""}
                  {r.status === "pending" && <> · <a href="#" onClick={async e => { e.preventDefault(); await fetch("/api/owner/palenque", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "withdraw", facility_id: p.id, request_id: r.id }) }); load() }}>retirar</a></>}</p>)}</div>}
            </div>
          ))}
        </>}
      </div>
    </div>
  )
}
