"use client"
import { useEffect, useRef, useState } from "react"

// Outbound links are for members. A member gets the real link (server decides, so the URL is not even in the page for visitors).
// A visitor gets a button; clicking it opens a short sign-up form.
export function GatedLink({ href, member, label, className, style }: { href: string | null; member: boolean; label: string; className?: string; style?: React.CSSProperties }) {
  const [open, setOpen] = useState(false)
  if (member && href) return <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style}>{label}</a>
  return (
    <>
      <button type="button" className={`gl ${className || ""}`} style={style} onClick={() => setOpen(true)}>{label}</button>
      {open && <JoinDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function JoinDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("")
  const [news, setNews] = useState(false)
  const [trap, setTrap] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [sent, setSent] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k)
  }, [onClose])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("")
    try {
      const r = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, newsletter: news, website: trap, purpose: "member", next: window.location.pathname }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) { setErr(d?.error || "No se pudo completar"); return }
      setSent(true)
    } catch { setErr("Sin conexión. Intenta de nuevo.") } finally { setBusy(false) }
  }
  return (
    <div className="gate-back" onClick={onClose}>
      <form className="gate-box" role="dialog" aria-modal="true" aria-labelledby="gate-t" onClick={e => e.stopPropagation()} onSubmit={submit}>
        {sent ? (<>
          <h3 id="gate-t">Revisa tu correo</h3>
          <p>Te enviamos un enlace de acceso a <strong>{email}</strong>. Ábrelo en este mismo navegador; vence en 15 minutos. Si no llega, revisa spam.</p>
          <div className="gate-row"><button type="button" onClick={onClose} className="gate-go">Cerrar</button></div>
        </>) : (<>
        <h3 id="gate-t">Los enlaces son para miembros</h3>
        <p>Crea tu cuenta gratuita para abrir los sitios, redes y fuentes de cada marca. Te enviamos un enlace de acceso; no hay contraseña. Si ya eres miembro, escribe el mismo correo.</p>
        <input ref={ref} type="email" required autoComplete="email" placeholder="tu@correo.com" value={email} onChange={e => setEmail(e.target.value)} aria-label="Correo electrónico" />
        <input type="text" name="website" value={trap} onChange={e => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", height: 0, width: 0, opacity: 0 }} />
        <label className="gate-chk"><input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} /> Quiero recibir el boletín de 3deMayo (opcional)</label>
        {err && <p className="gate-err" role="alert">{err}</p>}
        <div className="gate-row">
          <button type="submit" disabled={busy || !email.trim()} className="gate-go">{busy ? "Un momento…" : "Enviarme el enlace"}</button>
          <button type="button" onClick={onClose} className="gate-no">Ahora no</button>
        </div>
        <p className="gate-fine">Solo usamos tu correo para tu cuenta y no se confirma hasta que abras el enlace. El boletín es aparte y solo si lo marcas. <a href="/legal">Aviso legal</a></p>
        </>)}
      </form>
    </div>
  )
}
