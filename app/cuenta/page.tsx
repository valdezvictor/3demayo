"use client"
import { useCallback, useEffect, useState } from "react"
import { useLang } from "../components/LangContext"

interface Fav { kind: "palenque" | "brand"; slug: string; name: string; sub: string | null }
interface Me { email: string; newsletter: boolean; since: string; favorites: Fav[] }
const css = `.ct{background:#080808;color:#f0ebe0;min-height:100vh;font-family:'Inter',system-ui,sans-serif;padding:7rem max(16px,env(safe-area-inset-right,0px)) 4rem max(16px,env(safe-area-inset-left,0px))}
.ct .w{max-width:42rem;margin:0 auto}.ct h1{font-weight:300;font-size:1.9rem;margin:0 0 .3rem}.ct h2{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:#c29418;font-weight:500;margin:2rem 0 .8rem}
.ct p{color:#c8bfaa;line-height:1.55;font-size:.95rem}.ct .m{color:#8a7f6e;font-size:.85rem}.ct a{color:#f59e0b;text-decoration:none}.ct a:hover{text-decoration:underline}
.ct .row{border-top:1px solid #2a2520;padding:.8rem 0;display:flex;justify-content:space-between;gap:1rem;align-items:center;flex-wrap:wrap}
.ct button{background:transparent;color:#c8bfaa;border:1px solid #3a3228;padding:.45rem .9rem;font:inherit;font-size:.85rem;cursor:pointer}.ct button.d{color:#e07070;border-color:#6a2a2a}.ct button.p{background:#c29418;color:#000;border:0;font-weight:700}
.ct label.c{display:flex;gap:.6rem;align-items:flex-start;font-size:.95rem;color:#c8bfaa}.ct .e{color:#e07070;font-size:.9rem}`

export default function Cuenta() {
  const { t } = useLang()
  const [me, setMe] = useState<Me | null>(null), [state, setState] = useState<"load" | "out" | "in" | "gone">("load"), [err, setErr] = useState(""), [confirm, setConfirm] = useState(false)
  const load = useCallback(async () => {
    const r = await fetch("/api/member", { cache: "no-store" })
    if (r.status === 401) { setState("out"); return }
    if (r.ok) { setMe(await r.json()); setState("in") }
  }, [])
  useEffect(() => { load() }, [load])
  async function post(body: Record<string, unknown>) {
    setErr(""); const r = await fetch("/api/member", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    if (!r.ok) { setErr((await r.json().catch(() => ({}))).error || t("No se pudo guardar", "Could not save")); return false }
    return true
  }
  async function signOut() { await fetch("/api/member", { method: "DELETE" }); window.location.href = "/" }
  const href = (f: Fav) => (f.kind === "palenque" ? `/palenques/${f.slug}` : `/marcas/${f.slug}`)
  return (
    <div className="ct"><style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="w">
        <h1>{t("Mi cuenta", "My account")}</h1>
        {state === "load" && <p className="m">{t("Cargando…", "Loading…")}</p>}
        {state === "out" && <p>{t("Para ver tu cuenta, ", "To see your account, ")}<a href="/login?next=/cuenta">{t("entra con tu correo", "sign in with your email")}</a>.</p>}
        {state === "gone" && <p>{t("Tu cuenta fue eliminada. Gracias por haber estado aquí.", "Your account was deleted. Thank you for being here.")}</p>}
        {state === "in" && me && <>
          <p className="m">{me.email} · {t("miembro desde", "member since")} {new Date(me.since).toISOString().slice(0, 10)}</p>
          {err && <p className="e">{err}</p>}

          <h2>{t("Mi estante", "My shelf")}</h2>
          {me.favorites.length === 0 && <p className="m">{t("Aún no has guardado nada. Usa “Guardar en mi estante” en la página de un palenque o una marca.", "Nothing saved yet. Use “Save to my shelf” on a palenque or brand page.")}</p>}
          {me.favorites.map(f => (
            <div className="row" key={f.kind + f.slug}>
              <span><a href={href(f)}>{f.name}</a> <span className="m">· {f.kind === "palenque" ? t("Palenque", "Palenque") : t("Marca", "Brand")}{f.sub ? ` · ${f.sub}` : ""}</span></span>
              <button onClick={async () => { if (await post({ action: "fav_remove", kind: f.kind, slug: f.slug })) load() }}>{t("Quitar", "Remove")}</button>
            </div>
          ))}

          <h2>{t("Correos", "Email")}</h2>
          <label className="c"><input type="checkbox" checked={me.newsletter} onChange={async e => { if (await post({ action: "newsletter", on: e.target.checked })) load() }} /> {t("Quiero recibir novedades de 3deMayo. Puedes cambiarlo cuando quieras.", "I want news from 3deMayo. You can change this any time.")}</label>

          <h2>{t("Sesión", "Session")}</h2>
          <div className="row" style={{ borderTop: 0 }}><button onClick={signOut}>{t("Cerrar sesión", "Sign out")}</button></div>

          <h2>{t("Eliminar mi cuenta", "Delete my account")}</h2>
          <p className="m">{t("Borra tu cuenta, tu estante y tu suscripción. No se puede deshacer.", "Deletes your account, your shelf and your subscription. This cannot be undone.")}</p>
          {!confirm ? <button className="d" onClick={() => setConfirm(true)}>{t("Eliminar mi cuenta", "Delete my account")}</button>
            : <div className="row" style={{ borderTop: 0 }}><button className="d" onClick={async () => { if (await post({ action: "delete_account" })) { setMe(null); setState("gone") } }}>{t("Sí, eliminar todo", "Yes, delete everything")}</button><button onClick={() => setConfirm(false)}>{t("Cancelar", "Cancel")}</button></div>}
        </>}
      </div>
    </div>
  )
}
