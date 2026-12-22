"use client"
import Link from "next/link"
import { useEffect, useState } from "react"

type Obj = Record<string, any>
const bad = (v: any) => !v || v.error
function Card({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  const body = <div className="border border-[#2a2a2a] bg-[#0d0d0d] p-4 h-full"><p className="text-xs uppercase tracking-widest text-stone-500">{title}</p><div className="mt-2 text-sm text-stone-300 space-y-1">{children}</div></div>
  return href ? <Link href={href} className="block hover:opacity-90">{body}</Link> : body
}
const Big = ({ n, label }: { n: number | string; label: string }) => <p><span className="text-2xl text-stone-100 mr-2">{n}</span><span className="text-stone-500">{label}</span></p>

export default function AdminHome() {
  const [d, setD] = useState<Obj | null>(null), [err, setErr] = useState("")
  useEffect(() => { fetch("/api/admin/overview").then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j?.error || "Failed"); setD(j) }).catch(e => setErr(e.message)) }, [])
  if (err) return <div className="p-6 text-red-400 text-sm">{err}</div>
  if (!d) return <div className="p-6 text-stone-500 text-sm">Loading…</div>
  const w = d.waiting, h = d.health, waitingTotal = bad(w) ? 0 : w.brand_edits + w.brand_claims + w.palenque_claims
  const cfg = h.config as Record<string, boolean>
  const warn: string[] = []
  if (!bad(h.disk) && h.disk.used_pct >= 85) warn.push(`Disk is ${h.disk.used_pct}% full`)
  if (!bad(h.db) && h.db_ms > 1500) warn.push(`Database answered slowly (${h.db_ms} ms)`)
  for (const k of ["ADMIN_SESSION_SECRET", "MAIL_FROM", "SITE_URL", "ADMIN_EMAILS", "INVITE_POSTAL_ADDRESS"]) if (!cfg[k]) warn.push(`${k} is not set`)
  return (
    <div className="p-6 max-w-6xl">
      <h1 className="text-xl text-stone-100">Overview</h1>
      <p className="text-stone-500 text-sm mt-1">What needs you, and whether the server is healthy.</p>
      {warn.length > 0 && <div className="mt-3 border border-amber-700 bg-[#14110a] p-3 text-sm text-amber-300">{warn.map(x => <p key={x}>⚠ {x}</p>)}</div>}

      <div className="grid gap-4 mt-5 sm:grid-cols-2 lg:grid-cols-3">
        <Card title="Waiting for you" href="/admin/brand-claims">
          {bad(w) ? <p className="text-red-400">unavailable</p> : <><Big n={waitingTotal} label="to review" />
            <p className="text-xs text-stone-500">{w.brand_claims} brand ownership · {w.brand_edits} owner edits · {w.palenque_claims} palenque ownership</p></>}
        </Card>
        <Card title="Registry" href="/admin/productores">
          {bad(d.registry) ? <p className="text-red-400">unavailable</p> : <><Big n={d.registry.total} label="listings" /><p className="text-xs text-stone-500">{d.registry.full_profiles} full · {d.registry.basic_profiles} basic · {d.registry.verified} verified</p></>}
        </Card>
        <Card title="Research leads" href="/admin/research-leads">
          {bad(d.leads) ? <p className="text-red-400">unavailable</p> : <><Big n={d.leads.new || 0} label="new" /><p className="text-xs text-stone-500">{d.leads.checking || 0} checking · {d.leads.works || 0} works · {d.leads.applied || 0} applied · {d.leads.dead_end || 0} dead end</p></>}
        </Card>
        <Card title="Brands" href="/admin/brands">
          {bad(d.brands) ? <p className="text-red-400">unavailable</p> : <><Big n={d.brands.total} label="brands" /><p className="text-xs text-stone-500">{d.brands.expressions} bottles · {d.brands.owners} owner emails · {d.brands.shown_without_palenque} shown without a confirmed palenque</p></>}
        </Card>
        <Card title="Outreach pipeline" href="/admin/brand-contacts">
          {bad(d.contacts) ? <p className="text-red-400">unavailable</p> : <>
            <Big n={Object.values(d.contacts as Obj).reduce((a: number, b: any) => a + b, 0) as number} label="contacts" />
            <p className="text-xs text-stone-500">{["new", "invited", "replied", "claimed", "live", "declined", "do_not_contact"].map(s => `${d.contacts[s] || 0} ${s.replace("_", " ")}`).join(" · ")}</p></>}
        </Card>
        <Card title="Members" href="/admin/members">
          {bad(d.members) ? <p className="text-red-400">unavailable</p> : <><Big n={d.members.total} label="members" /><p className="text-xs text-stone-500">{d.members.newsletter} on newsletter · {d.members.week} new this week · {d.members.saved} saved items</p></>}
        </Card>
      </div>

      <h2 className="text-stone-100 mt-8">System health</h2>
      <p className="text-stone-500 text-xs mt-1">Checked {new Date(h.checked_at).toLocaleTimeString()}. Reload the page to refresh. Configuration shows names only, never values.</p>
      <div className="grid gap-4 mt-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card title="Server">
          <p>App up {h.app.uptime_hours} h · memory {h.app.rss_mb} MB</p>
          {bad(h.disk) ? <p className="text-red-400">disk unavailable</p> : <p className={h.disk.used_pct >= 85 ? "text-amber-400" : ""}>Disk {h.disk.used_pct}% used · {h.disk.free_gb} GB free</p>}
          <p className="text-xs text-stone-500">Node {h.app.node}</p>
        </Card>
        <Card title="Database">
          {bad(h.db) ? <p className="text-red-400">unavailable</p> : <><p>Size {h.db.size} · {h.db.connections} connections</p><p className="text-xs text-stone-500">Round trip for these counts: {h.db_ms} ms</p></>}
        </Card>
        <Card title="Configuration">
          {Object.entries(cfg).map(([k, v]) => <p key={k} className={v ? "text-stone-400" : "text-amber-400"}>{v ? "✓" : "✗"} {k}</p>)}
        </Card>
      </div>
      <p className="text-xs text-stone-600 mt-4">Backups and SES sending status can’t be read from the server; check RDS snapshots and the SES console directly.</p>
    </div>
  )
}
