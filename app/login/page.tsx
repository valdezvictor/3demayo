"use client"
import { useEffect, useState } from "react"
import { useLang } from "../components/LangContext"

type Who = "member" | "owner"
const css = `.lg{background:#080808;color:#f0ebe0;min-height:100vh;font-family:'Inter',system-ui,sans-serif;padding:7rem max(16px,env(safe-area-inset-right,0px)) 4rem max(16px,env(safe-area-inset-left,0px))}
.lg .w{max-width:30rem;margin:0 auto}.lg h1{font-weight:300;font-size:1.9rem;margin:0 0 .4rem}.lg p{color:#c8bfaa;line-height:1.55;font-size:.95rem}.lg .m{color:#8a7f6e;font-size:.85rem}
.lg .tabs{display:flex;gap:.5rem;margin:1.2rem 0 .4rem;flex-wrap:wrap}.lg .tab{background:#111;border:1px solid #2a2520;color:#c8bfaa;padding:.55rem .9rem;cursor:pointer;font:inherit}.lg .tab[aria-pressed=true]{border-color:#c29418;color:#f59e0b}
.lg input[type=email]{width:100%;box-sizing:border-box;background:#111;border:1px solid #2a2520;color:#f0ebe0;padding:.75rem;font:inherit;margin-top:.8rem}
.lg .go{background:#c29418;color:#000;border:0;padding:.75rem 1.4rem;font-weight:700;margin-top:1rem;cursor:pointer}.lg .go:disabled{opacity:.5}.lg .e{color:#e07070}.lg a{color:#f59e0b}
.lg label.c{display:flex;gap:.5rem;align-items:flex-start;font-size:.85rem;color:#c8bfaa;margin-top:.8rem}`

export default function Login() {
  const { t } = useLang()
  const [who, setWho] = useState<Who>("member"), [email, setEmail] = useState(""), [news, setNews] = useState(false), [hp, setHp] = useState("")
  const [st, setSt] = useState<"idle" | "busy" | "sent" | "err">("idle"), [err, setErr] = useState(""), [next, setNext] = useState("")
  useEffect(() => { const p = new URLSearchParams(window.location.search); if (p.get("tipo") === "marca") setWho("owner"); setNext(p.get("next") || "") }, [])
  async function go(e: React.FormEvent) {
    e.preventDefault(); setSt("busy"); setErr("")
    const r = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, purpose: who, newsletter: who === "member" && news, next: next || undefined, website: hp }) })
    if (r.ok) setSt("sent"); else { setSt("err"); setErr((await r.json().catch(() => ({}))).error || t("No se pudo enviar el enlace", "Could not send the link")) }
  }
  return (
    <div className="lg"><style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="w">
        <h1>{t("Entrar", "Sign in")}</h1>
        <p>{t("Sin contraseña: te enviamos un enlace por correo. Si es tu primera vez, tu cuenta se crea al abrirlo.", "No password: we email you a link. If this is your first time, your account is created when you open it.")}</p>
        <div className="tabs" role="group" aria-label={t("Tipo de acceso", "Type of access")}>
          <button type="button" className="tab" aria-pressed={who === "member"} onClick={() => { setWho("member"); setSt("idle") }}>{t("Soy miembro", "I am a member")}</button>
          <button type="button" className="tab" aria-pressed={who === "owner"} onClick={() => { setWho("owner"); setSt("idle") }}>{t("Soy dueño de una marca o palenque", "I own a brand or palenque")}</button>
        </div>
        {st === "sent" ? <p>{t("Si el correo puede entrar, recibirás un enlace en unos segundos. Dura 15 minutos y sirve una sola vez. Revisa también Promociones o Spam.", "If that email can sign in, you will get a link in a few seconds. It lasts 15 minutes and works once. Check Promotions or Spam too.")}</p>
        : <form onSubmit={go}>
          <input type="email" required maxLength={254} autoComplete="email" placeholder={t("tu@correo.com", "you@email.com")} value={email} onChange={e => setEmail(e.target.value)} aria-label={t("Correo", "Email")} />
          <input type="text" name="website" value={hp} onChange={e => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
          {who === "member" && <label className="c"><input type="checkbox" checked={news} onChange={e => setNews(e.target.checked)} /> {t("Quiero recibir novedades de 3deMayo (opcional).", "I would like news from 3deMayo (optional).")}</label>}
          <button className="go" disabled={st === "busy"}>{st === "busy" ? t("Enviando…", "Sending…") : t("Enviarme el enlace", "Email me the link")}</button>
          {st === "err" && <p className="e">{err}</p>}
        </form>}
        {who === "owner" && <p className="m" style={{ marginTop: "1.2rem" }}>{t("Solo funciona con el correo que aprobamos para tu marca. ¿Aún no la reclamas? Abre la página de tu marca en ", "It only works with the email we approved for your brand. Not claimed yet? Open your brand page in ")}<a href="/marcas">{t("Marcas", "Brands")}</a>{t(" y usa “Reclamar esta marca”.", " and use “Reclamar esta marca”.")}</p>}
        <p className="m" style={{ marginTop: "1.2rem" }}>{t("¿Eres palenque? Reclama tu perfil desde la página de tu palenque en ", "Palenque owner? Claim your profile from your palenque page in ")}<a href="/palenques">Palenques</a>{t(". El acceso para palenques aún no está disponible; te escribimos cuando revisemos tu solicitud.", ". Palenque sign-in is not available yet; we will write to you when we review your request.")}</p>
        <p className="m">{t("¿Solo quieres novedades, sin cuenta? ", "Just want news, no account? ")}<a href="/register">{t("Suscríbete aquí", "Subscribe here")}</a>.</p>
      </div>
    </div>
  )
}
