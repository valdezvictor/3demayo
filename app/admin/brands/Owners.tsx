"use client"
import { useCallback, useEffect, useState } from "react"
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm"

// Who may sign in (by email link) to manage this brand on /mi-marca. Only an admin can add an owner.
export default function Owners({ brandId, onError }: { brandId: number; onError: (m: string) => void }) {
  const [rows, setRows] = useState<{ email: string; last_login_at: string | null }[]>([]), [email, setEmail] = useState("")
  const load = useCallback(async () => { const r = await fetch(`/api/admin/brand-owners?brand_id=${brandId}`); if (r.ok) setRows(await r.json()) }, [brandId])
  useEffect(() => { load() }, [load])
  async function call(action: "add" | "remove", em: string) {
    onError("")
    const r = await fetch("/api/admin/brand-owners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, brand_id: brandId, email: em }) })
    const d = await r.json().catch(() => ({})); if (!r.ok) onError(d?.error || "Failed"); else { setEmail(""); load() }
  }
  return (
    <div className="mt-3 border-t border-[#222] pt-2">
      <p className="text-xs text-stone-400">Brand owners (can sign in at /mi-marca)</p>
      {rows.map(o => <p key={o.email} className="text-xs text-stone-300 mt-1">{o.email} <span className="text-stone-600">{o.last_login_at ? `· last in ${o.last_login_at.slice(0, 10)}` : "· never signed in"}</span> <button className="text-red-400 ml-2" onClick={() => call("remove", o.email)}>remove</button></p>)}
      <div className="flex gap-2 mt-1"><input className={`${inp} max-w-xs`} placeholder="owner@email.com" value={email} onChange={e => setEmail(e.target.value)} /><button className="border border-stone-600 text-stone-300 px-2 text-xs" onClick={() => call("add", email)}>Add owner</button></div>
    </div>
  )
}
