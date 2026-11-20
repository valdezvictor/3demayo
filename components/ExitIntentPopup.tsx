"use client"
import { useState, useEffect, useRef } from "react"

export default function ExitIntentPopup() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle")
  const fired = useRef(false)

  useEffect(() => {
    try {
      if (localStorage.getItem("exit_popup_seen")) return
    } catch {}
    const handler = (e: MouseEvent) => {
      if (e.clientY < 20 && !fired.current) {
        fired.current = true
        setOpen(true)
      }
    }
    document.addEventListener("mouseleave", handler)
    return () => document.removeEventListener("mouseleave", handler)
  }, [])

  const dismiss = () => {
    setOpen(false)
    try { localStorage.setItem("exit_popup_seen", "1") } catch {}
  }

  const submit = async () => {
    if (!email) return
    try {
      const r = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "exit-popup" }),
      })
      setStatus(r.ok ? "ok" : "err")
      if (r.ok) setTimeout(dismiss, 2000)
    } catch {
      setStatus("err")
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)" }}
      onClick={(e) => { if (e.target === e.currentTarget) dismiss() }}
    >
      <div className="relative w-full max-w-md rounded-xl border border-amber-500/30 bg-zinc-900 p-8 shadow-2xl">
        <button
          onClick={dismiss}
          className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-200 text-xl leading-none"
          aria-label="Cerrar"
        >
          ✕
        </button>

        <div className="mb-6 text-center">
          <div className="mb-3 text-4xl">🌵</div>
          <h2 className="mb-2 font-serif text-2xl font-bold text-amber-400">
            Antes de que te vayas
          </h2>
          <p className="text-sm text-zinc-400">
            Únete a la comunidad que preserva el mezcal ancestral.
            Nuevos palenques, maestras y artículos — directo a tu correo.
          </p>
        </div>

        {status === "ok" ? (
          <p className="text-center text-green-400 font-medium">
            ¡Bienvenido a la comunidad! 🎉
          </p>
        ) : (
          <div className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              placeholder="tu@correo.com"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
            />
            <button
              onClick={submit}
              className="w-full rounded-lg bg-amber-500 py-3 text-sm font-semibold text-black transition hover:bg-amber-400"
            >
              Únete — es gratis
            </button>
            {status === "err" && (
              <p className="text-center text-xs text-red-400">
                Algo salió mal. Intenta de nuevo.
              </p>
            )}
            <p className="text-center text-xs text-zinc-600">
              Sin spam. Cancela cuando quieras.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
