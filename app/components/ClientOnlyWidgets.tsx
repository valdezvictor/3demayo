"use client"
import dynamic from "next/dynamic"

// Loaded in the browser only (they use window and scroll events). Kept in a client file because Next 15 requires it.
const ExitIntentPopup = dynamic(() => import("../../components/ExitIntentPopup"), { ssr: false })
const StickyRegisterBar = dynamic(() => import("../../components/StickyRegisterBar"), { ssr: false })

export default function ClientOnlyWidgets() {
  return (<><ExitIntentPopup /><StickyRegisterBar /></>)
}
