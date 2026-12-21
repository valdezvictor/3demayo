"use client"
import { useEffect, useState } from "react"
export default function Baja() {
  const [t, setT] = useState(""), [st, setSt] = useState<"idle" | "busy" | "ok" | "err">("idle")
  useEffect(() => { setT(new URLSearchParams(window.location.search).get("t") || "") }, [])
  async function go() { setSt("busy"); const r = await fetch("/api/baja", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t }) }); setSt(r.ok ? "ok" : "err") }
  return (
    <main style={{ background: "#080808", color: "#f0ebe0", minHeight: "100vh", padding: "6rem 1rem", fontFamily: "system-ui,sans-serif" }}>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <h1 style={{ fontWeight: 300 }}>No recibir más mensajes</h1>
        {st === "ok" ? <p>Listo. No volveremos a escribirte.</p> : <>
          <p style={{ color: "#c8bfaa", lineHeight: 1.6 }}>Confirma que no quieres recibir más correos de 3deMayo. No tienes que explicarnos nada.</p>
          <button disabled={!t || st === "busy"} onClick={go} style={{ background: "#c29418", color: "#000", border: 0, padding: ".7rem 1.3rem", fontWeight: 700, cursor: "pointer" }}>{st === "busy" ? "Un momento…" : "Confirmar"}</button>
          {st === "err" && <p style={{ color: "#e07070" }}>Este enlace no es válido. Escríbenos a hola@3demayo.com y lo resolvemos.</p>}
        </>}
      </div>
    </main>
  )
}
