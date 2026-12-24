"use client"
import { useEffect, useState } from "react"
export default function BoletinBaja() {
  const [t, setT] = useState(""), [st, setSt] = useState<"idle" | "busy" | "ok" | "err">("idle")
  useEffect(() => { setT(new URLSearchParams(window.location.search).get("t") || "") }, [])
  async function go() { setSt("busy"); const r = await fetch("/api/boletin/baja", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t }) }); setSt(r.ok ? "ok" : "err") }
  return (
    <main style={{ background: "#080808", color: "#f0ebe0", minHeight: "100vh", padding: "6rem 1rem", fontFamily: "system-ui,sans-serif" }}>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <h1 style={{ fontWeight: 300 }}>Darme de baja del boletín</h1>
        {st === "ok" ? <p>Listo. No volverás a recibir el boletín de 3deMayo. Tu cuenta, si tienes una, sigue igual. / Done: you will not receive the newsletter again.</p> : <>
          <p style={{ color: "#c8bfaa", lineHeight: 1.6 }}>Confirma que no quieres recibir más novedades de 3deMayo por correo. No tienes que explicarnos nada. / Confirm you no longer want the 3deMayo newsletter.</p>
          <button disabled={!t || st === "busy"} onClick={go} style={{ background: "#c29418", color: "#000", border: 0, padding: ".7rem 1.3rem", fontWeight: 700, cursor: "pointer" }}>{st === "busy" ? "Un momento…" : "Darme de baja"}</button>
          {st === "err" && <p style={{ color: "#e07070" }}>Este enlace no es válido. Escríbenos a hola@3demayo.com y lo resolvemos.</p>}
        </>}
      </div>
    </main>
  )
}
