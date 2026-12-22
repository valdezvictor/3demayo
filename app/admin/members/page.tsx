"use client"
import { useCallback, useEffect, useState } from "react"

interface M { id: number; email: string; newsletter_opt_in: boolean; email_verified_at: string | null; source: string | null; created_at: string; last_seen_at: string; saved: number }
interface Counts { total: number; verified: number; newsletter: number; week: number }
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm"
const d = (s: string) => new Date(s).toISOString().slice(0, 10)

export default function MembersPage() {
  const [items, setItems] = useState<M[]>([]), [counts, setCounts] = useState<Counts | null>(null), [q, setQ] = useState(""), [only, setOnly] = useState(""), [err, setErr] = useState(""), [sure, setSure] = useState<number | null>(null), [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    setLoading(true); setErr("")
    try { const sp = new URLSearchParams(); if (q) sp.set("q", q); if (only) sp.set("only", only); const r = await fetch(`/api/admin/members?${sp}`); const j = await r.json(); if (!r.ok) throw new Error(j?.error || "Failed"); setItems(j.items); setCounts(j.counts) } catch (e: any) { setErr(e.message) } finally { setLoading(false) }
  }, [q, only])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])
  async function del(id: number) {
    const r = await fetch("/api/admin/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete", id }) })
    const j = await r.json().catch(() => ({})); if (!r.ok) setErr(j?.error || "Failed"); else { setSure(null); load() }
  }
  const exportHref = `/api/admin/members?format=csv${only ? `&only=${only}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`
  return (
    <div className="p-6 max-w-6xl">
      <h1 className="text-xl text-stone-100">Members</h1>
      <p className="text-stone-500 text-sm mt-1">People who signed in by email link. Private. “Verified” means they opened the link we sent. Delete only on request.</p>
      {counts && <div className="flex flex-wrap gap-6 mt-3 text-sm text-stone-300"><span>{counts.total} total</span><span>{counts.verified} verified</span><span>{counts.newsletter} on the newsletter</span><span>{counts.week} joined in the last 7 days</span></div>}
      <div className="flex flex-wrap gap-2 mt-4 items-center">
        <input className={`${inp} w-64`} placeholder="Search email" value={q} onChange={e => setQ(e.target.value)} />
        <select className={inp} value={only} onChange={e => setOnly(e.target.value)}><option value="">All</option><option value="newsletter">On the newsletter</option><option value="unverified">Not verified</option></select>
        <a className="text-xs text-amber-500 underline" href={exportHref}>Export CSV</a>
      </div>
      {err && <p className="text-red-400 text-sm mt-3">{err}</p>}
      {loading && <p className="text-stone-500 text-sm mt-3">Loading…</p>}
      {!loading && items.length === 0 && <p className="text-stone-500 text-sm mt-3">No members match.</p>}
      <div className="mt-3">
        {items.map(m => (
          <div key={m.id} className="border-t border-[#222] py-2 text-sm flex flex-wrap items-center justify-between gap-2">
            <span className="text-stone-200">{m.email} <span className="text-stone-500 text-xs">· joined {d(m.created_at)} · last seen {d(m.last_seen_at)} · {m.email_verified_at ? "verified" : "not verified"}{m.newsletter_opt_in ? " · newsletter" : ""}{m.saved ? ` · ${m.saved} saved` : ""}</span></span>
            {sure === m.id ? <span className="text-xs"><button className="text-red-400 mr-3" onClick={() => del(m.id)}>Yes, delete (cannot be undone)</button><button className="text-stone-400" onClick={() => setSure(null)}>Cancel</button></span>
              : <button className="text-xs text-stone-500 hover:text-red-400" onClick={() => setSure(m.id)}>Delete</button>}
          </div>
        ))}
      </div>
    </div>
  )
}
