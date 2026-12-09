"use client"
import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

export default function StickyRegisterBar() {
  const [dismissed, setDismissed] = useState(false)
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname() ?? ''
  const isEnglish = pathname?.startsWith("/en")

  useEffect(() => {
    setMounted(true)
    try {
      if (localStorage.getItem("sticky_bar_dismissed")) {
        setDismissed(true)
      }
    } catch {}
  }, [])

  const dismiss = () => {
    setDismissed(true)
    try { localStorage.setItem("sticky_bar_dismissed", "1") } catch {}
  }

  if (!mounted || dismissed) return null

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-amber-500/40 bg-zinc-950/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <p className="text-sm text-zinc-300 leading-tight">
          <span className="text-amber-400 font-semibold">🌵 3deMayo</span>
          <span className="hidden sm:inline">
            {isEnglish
              ? " — Join the community preserving ancestral mezcal."
              : " — Únete a la comunidad que preserva el mezcal ancestral."}
          </span>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/register"
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-amber-400 whitespace-nowrap"
          >
            {isEnglish ? "Join free" : "Registrarme gratis"}
          </Link>
          <button
            onClick={dismiss}
            className="text-zinc-500 hover:text-zinc-300 text-base leading-none px-1"
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  )
}
