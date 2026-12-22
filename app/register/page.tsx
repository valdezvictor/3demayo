"use client"
import { useState } from "react"

const ROLES = [
  { value: "enthusiast",  en: "Mezcal Enthusiast",        es: "Aficionado al Mezcal" },
  { value: "bartender",   en: "Bartender / Mixologist",   es: "Bartender / Mixólogo" },
  { value: "restaurant",  en: "Restaurant / Buyer",       es: "Restaurante / Comprador" },
  { value: "producer",    en: "Producer / Palenque",      es: "Productor / Palenque" },
  { value: "media",       en: "Media / Influencer",       es: "Medios / Influencer" },
  { value: "other",       en: "Other",                    es: "Otro" },
]

type Status = "idle" | "loading" | "ok" | "err"

export default function RegisterPage() {
  const [name, setName]   = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole]   = useState("")
  const [status, setStatus] = useState<Status>("idle")

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setStatus("loading")
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, role, source: "register-page" }),
      })
      setStatus(r.ok ? "ok" : "err")
    } catch {
      setStatus("err")
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1rem", background: "#080808" }}>
      <div style={{ width: "100%", maxWidth: 520 }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>🌵</div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "#e8e2d6", marginBottom: "0.4rem", lineHeight: 1.2 }}>
            Join the 3deMayo Community
          </h1>
          <p style={{ color: "#6b6358", fontSize: "0.85rem", marginBottom: "0.25rem" }}>
            Únete a la comunidad 3deMayo
          </p>
          <p style={{ color: "#9a9080", fontSize: "0.95rem", lineHeight: 1.6, marginTop: "0.75rem" }}>
            Palenques, maestras, agave culture and ancestral mezcal — straight to your inbox.
            <span style={{ display: "block", color: "#6b6358", fontSize: "0.85rem", marginTop: "0.2rem" }}>
              Palenques, maestras, cultura del agave y mezcal ancestral.
            </span>
          </p>
        </div>
        <p style={{ textAlign: "center", color: "#6b6358", fontSize: "0.85rem", marginBottom: "1rem" }}>
          Already have access? / ¿Ya tienes acceso? <a href="/login" style={{ color: "#c8832a" }}>Sign in / Entrar</a>
        </p>
        <div style={{ background: "#111", border: "1px solid #2a2720", borderRadius: 16, padding: "2rem" }}>
          {status === "ok" ? (
            <div style={{ textAlign: "center", padding: "1rem 0" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🎉</div>
              <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#c8832a", marginBottom: "0.75rem" }}>
                You are part of the community!
              </h2>
              <p style={{ color: "#9a9080", fontSize: "0.95rem", lineHeight: 1.6 }}>
                Articles, recipes and guides about ancestral mezcal on their way.
                <span style={{ display: "block", color: "#6b6358", fontSize: "0.85rem", marginTop: "0.3rem" }}>
                  Artículos, recetas y guías sobre mezcal artesanal en camino.
                </span>
              </p>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div style={{ marginBottom: "1.25rem" }}>
                <label style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem", color: "#c8c0b0", fontSize: "0.95rem" }}>
                  First Name <span style={{ color: "#c8832a" }}>*</span>
                  <span style={{ display: "block", color: "#6b6358", fontWeight: 400, fontSize: "0.8rem" }}>Nombre</span>
                </label>
                <input
                  value={name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
                  required
                  placeholder="Your first name / Tu nombre"
                  style={{ width: "100%", padding: "0.75rem 1rem", border: "2px solid #2a2720", borderRadius: 8, fontSize: "1rem", boxSizing: "border-box" as const, background: "#1a1916", color: "#e8e2d6", outline: "none" }}
                />
              </div>
              <div style={{ marginBottom: "1.25rem" }}>
                <label style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem", color: "#c8c0b0", fontSize: "0.95rem" }}>
                  Email <span style={{ color: "#c8832a" }}>*</span>
                  <span style={{ display: "block", color: "#6b6358", fontWeight: 400, fontSize: "0.8rem" }}>Correo electrónico</span>
                </label>
                <input
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                  type="email"
                  required
                  placeholder="you@email.com"
                  style={{ width: "100%", padding: "0.75rem 1rem", border: "2px solid #2a2720", borderRadius: 8, fontSize: "1rem", boxSizing: "border-box" as const, background: "#1a1916", color: "#e8e2d6", outline: "none" }}
                />
              </div>
              <div style={{ marginBottom: "1.75rem" }}>
                <label style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem", color: "#c8c0b0", fontSize: "0.95rem" }}>
                  I am a... <span style={{ color: "#c8832a" }}>*</span>
                  <span style={{ display: "block", color: "#6b6358", fontWeight: 400, fontSize: "0.8rem" }}>Soy...</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  {ROLES.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      style={{
                        padding: "0.6rem 0.75rem",
                        border: role === r.value ? "2px solid #c8832a" : "2px solid #2a2720",
                        borderRadius: 8,
                        background: role === r.value ? "#1f1208" : "#1a1916",
                        color: role === r.value ? "#c8832a" : "#9a9080",
                        fontSize: "0.8rem",
                        fontWeight: role === r.value ? 700 : 400,
                        cursor: "pointer",
                        textAlign: "left" as const,
                        lineHeight: 1.3,
                      }}
                    >
                      <span style={{ display: "block" }}>{r.en}</span>
                      <span style={{ display: "block", fontSize: "0.72rem", opacity: 0.7 }}>{r.es}</span>
                    </button>
                  ))}
                </div>
              </div>
              {status === "err" && (
                <p style={{ color: "#ef4444", marginBottom: "1rem", fontSize: "0.9rem" }}>
                  Something went wrong. Please try again. / Hubo un error. Intenta de nuevo.
                </p>
              )}
              <button
                type="submit"
                disabled={status === "loading" || !role}
                style={{
                  width: "100%",
                  padding: "0.9rem",
                  background: role ? "#c8832a" : "#3a3028",
                  color: role ? "white" : "#6b6358",
                  border: "none",
                  borderRadius: 8,
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: role ? "pointer" : "not-allowed",
                }}
              >
                {status === "loading" ? "Joining... / Enviando..." : "Join the Community — Free / Únete Gratis"}
              </button>
              <p style={{ textAlign: "center", color: "#4a4440", fontSize: "0.78rem", marginTop: "1rem" }}>
                No spam. Unsubscribe anytime. · Sin spam. Cancela cuando quieras.
              </p>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
