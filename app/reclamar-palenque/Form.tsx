"use client"
import { useState } from "react"
const css = `.rc{background:#080808;color:#f0ebe0;min-height:100vh;font-family:'Inter',system-ui,sans-serif;padding:6rem max(16px,env(safe-area-inset-right,0px)) 4rem max(16px,env(safe-area-inset-left,0px))}
.rc .w{max-width:34rem;margin:0 auto}.rc h1{font-weight:300;font-size:1.8rem;margin:0 0 .5rem}.rc p{color:#c8bfaa;line-height:1.55;font-size:.95rem}
.rc label{display:block;font-size:.8rem;color:#8a7f6e;margin-top:.9rem}.rc input,.rc textarea,.rc select{width:100%;box-sizing:border-box;background:#111;border:1px solid #2a2520;color:#f0ebe0;padding:.65rem;font:inherit;margin-top:.25rem}
.rc button{background:#c29418;color:#000;border:0;padding:.7rem 1.3rem;font-weight:700;margin-top:1.2rem;cursor:pointer}.rc button:disabled{opacity:.5}.rc .e{color:#e07070}.rc a{color:#f59e0b}`
export default function Form({ slug }: { slug: string }) {
  const [v, setV] = useState({ name: "", email: "", phone: "", role: "", brand_names: "", proof_url: "", message: "", website: "" })
  const [st, setSt] = useState<"idle" | "busy" | "ok" | "err">("idle"), [err, setErr] = useState("")
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<any>) => setV({ ...v, [k]: e.target.value })
  async function go(e: React.FormEvent) {
    e.preventDefault(); setSt("busy"); setErr("")
    const r = await fetch("/api/palenques/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...v, slug }) })
    if (r.ok) setSt("ok"); else { setSt("err"); setErr((await r.json().catch(() => ({}))).error || "No se pudo enviar") }
  }
  return (
    <div className="rc"><style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="w"><h1>Reclamar mi palenque</h1>
        <p style={{ fontSize: ".85rem", color: "#8a7f6e" }}>¿Dueño de una marca? <a href="/login?tipo=marca">Entra aquí</a>.</p>
        {!slug ? <p>Abre esta página desde la página de tu palenque en <a href="/palenques">3deMayo</a>.</p>
        : st === "ok" ? <p>Gracias. Revisaremos tu solicitud y te escribiremos al correo que indicaste. No publicamos tus datos de contacto. Todavía no hay acceso para palenques: cuando lo haya, te avisaremos a ese correo, y también podrás entrar desde <a href="/login">3demayo.com/login</a>.</p>
        : <form onSubmit={go}>
          <p>Cuéntanos quién eres y cómo se relaciona contigo este palenque. Comparamos tus datos con lo que ya sabemos y una persona del equipo revisa cada solicitud antes de darte acceso.</p>
          <label>Tu nombre<input required maxLength={120} value={v.name} onChange={set("name")} /></label>
          <label>Correo donde podamos escribirte<input required type="email" maxLength={254} value={v.email} onChange={set("email")} autoComplete="email" /></label>
          <label>Teléfono o WhatsApp (opcional)<input maxLength={40} value={v.phone} onChange={set("phone")} /></label>
          <label>Tu relación con el palenque<select value={v.role} onChange={set("role")}><option value="">Elige…</option><option>Dueño/a</option><option>Maestro/a mezcalero/a</option><option>Representante o equipo de la marca</option><option>Otro</option></select></label>
          <label>¿Qué marcas se elaboran aquí? (sepáralas con coma)<input maxLength={300} value={v.brand_names} onChange={set("brand_names")} /></label>
          <label>Enlace que nos ayude a confirmar (sitio, Facebook o Instagram del palenque)<input maxLength={300} placeholder="https://" value={v.proof_url} onChange={set("proof_url")} /></label>
          <label>Algo más que quieras decirnos<textarea rows={3} maxLength={1000} value={v.message} onChange={set("message")} /></label>
          <input type="text" name="website" value={v.website} onChange={set("website")} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
          <button disabled={st === "busy"}>{st === "busy" ? "Enviando…" : "Enviar solicitud"}</button>
          {st === "err" && <p className="e">{err}</p>}
        </form>}
      </div>
    </div>
  )
}
