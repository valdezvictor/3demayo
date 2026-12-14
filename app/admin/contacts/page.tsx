"use client"
import { buildInvite, Lang, Channel } from "./invites"
import { APPLY_FIELDS, applyFinding, buildPrefill, Finding, mergeFindings, mergeIntoContact } from "./prefill"
import { useCallback, useEffect, useState } from "react"
import FacilityPicker, { FacilityHit } from "../_components/FacilityPicker"
import VerifyControl from "../_components/VerifyControl"

interface Contact {
  id: number; facility_id: number; owner_name: string | null; contact_email: string | null; whatsapp: string | null
  instagram_handle: string | null; facebook_url: string | null; contact_source: string | null
  consent_status: string; outreach_status: string; last_contacted_at: string | null; notes: string | null
  facility_name: string; municipality: string; state: string; facility_slug: string
  invite_hook_es: string | null; invite_hook_en: string | null; profile_mode: "full" | "basic"
  verified_level: string | null; verified_at: string | null; verified_note: string | null
}

const OUTREACH = [
  { key: "not_contacted", label: "Not contacted" }, { key: "contacted", label: "Contacted" }, { key: "replied", label: "Replied" },
  { key: "claimed", label: "Claimed" }, { key: "declined", label: "Declined" }, { key: "do_not_contact", label: "Do not contact" },
]
const SOURCES = [
  { key: "business_social_profile", label: "Business Facebook / Instagram page" }, { key: "business_website", label: "Business website" },
  { key: "met_in_person", label: "Met in person" }, { key: "referral", label: "Referral" }, { key: "self_submitted", label: "Self-submitted" }, { key: "other", label: "Other" },
]
const CONSENT = [
  { key: "none", label: "No consent yet" }, { key: "contact_ok", label: "OK to contact" }, { key: "listing_ok", label: "OK to list" }, { key: "both", label: "Contact + listing OK" },
]
const badge: Record<string, string> = {
  not_contacted: "border-stone-700 text-stone-400", contacted: "border-blue-700 text-blue-400", replied: "border-amber-600 text-amber-500",
  claimed: "border-green-700 text-green-500", declined: "border-stone-700 text-stone-500", do_not_contact: "border-red-800 text-red-400",
}
const emptyForm = { invite_hook_es: "", invite_hook_en: "", owner_name: "", contact_email: "", whatsapp: "", instagram_handle: "", facebook_url: "", contact_source: "business_social_profile", notes: "" }
// The verified story hook saved in the notes by the research-lead pre-fill.
const hookSource = (notes: string | null | undefined) => (notes || "").match(/^Story hook:\s*(.+)$/m)?.[1]?.trim() || ""
async function draftHook(text: string): Promise<{ es: string; en: string }> {
  const r = await fetch("/api/admin/contacts/hook", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error || "Could not draft")
  return d
}

export default function ContactsPage() {
  const [items, setItems] = useState<Contact[]>([])
  const [filter, setFilter] = useState("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [facility, setFacility] = useState<FacilityHit | null>(null)
  const [drafting, setDrafting] = useState<number | null>(null) // 0 = the add form, else a contact id
  const [copied, setCopied] = useState<number | null>(null)
  const [lang, setLang] = useState<Lang>("es")
  const [channel, setChannel] = useState<Channel>("facebook")
  const [sugg, setSugg] = useState<{ leadId: number; title: string; findings: Finding[] } | null>(null)

  const load = useCallback(() => {
    fetch("/api/admin/contacts")
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d?.error || "Could not load"); return d })
      .then((d: Contact[]) => { setItems(d); setError(""); setLoading(false) })
      .catch(e => { setError(e.message); setLoading(false) })
  }, [])
  useEffect(load, [load])
  // Arrive from a research lead (?from_lead=ID): pre-fill the add form from its verified findings.
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("from_lead"))
    if (!Number.isInteger(id) || id < 1) return
    fetch("/api/admin/research-leads")
      .then(r => (r.ok ? r.json() : Promise.reject(new Error("Could not load the research lead"))))
      .then((leads: any[]) => {
        const l = leads.find(x => Number(x.id) === id)
        if (!l) { setError("That research lead was not found"); return }
        const findings = mergeFindings(l.enrichment)
        if (!findings.length) { setError("That lead has no findings yet. Run enrichment on it first."); return }
        setSugg({ leadId: id, title: l.title, findings })
        if (l.facility_id && l.facility_name) setFacility({ id: l.facility_id, slug: l.facility_slug, name: l.facility_name, municipality: l.municipality, state: l.state })
        else {
          // The lead is not linked to a listing: try the name before the colon in its title ("Real Minero: family and contacts").
          const guess = String(l.title || "").split(":")[0].trim()
          if (guess.length >= 2) {
            fetch(`/api/admin/facility-search?q=${encodeURIComponent(guess)}`)
              .then(r => (r.ok ? r.json() : []))
              .then((hits: FacilityHit[]) => {
                if (Array.isArray(hits) && hits.length === 1) setFacility(hits[0])
                else setError(hits?.length ? `This lead is not linked to a listing and “${guess}” matches ${hits.length}. Pick the right one above, then save.` : `This lead is not linked to a listing and nothing matches “${guess}”. Search for the listing above, then save.`)
              })
              .catch(() => setError("This lead is not linked to a listing. Pick one above, then save."))
          } else setError("This lead is not linked to a listing. Pick one above, then save.")
        }
        setForm(prev => buildPrefill(findings, id, prev))
        setAdding(true)
      })
      .catch(e => setError(e.message))
  }, [])

  async function patch(id: number, body: Record<string, unknown>) {
    const r = await fetch("/api/admin/contacts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }) })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Update failed"); return }
    setError(""); load()
  }

  const existingHere = facility ? items.filter(c => Number(c.facility_id) === Number(facility.id)) : []

  function closeForm() {
    setForm(emptyForm); setFacility(null); setAdding(false); setError(""); setSugg(null); window.history.replaceState(null, "", "/admin/contacts")
  }

  // Put the form's values into a contact that already exists: blanks are filled, nothing is overwritten.
  async function updateExisting(c: Contact) {
    const m = mergeIntoContact(c, form)
    if (!Object.keys(m.patch).length) {
      setError(m.kept.length ? `Nothing new to add: ${c.facility_name} already has a different ${m.kept.join(", ")}. Edit the card by hand if you want to replace it.` : "Nothing new to add: that contact already has these values.")
      return
    }
    const r = await fetch("/api/admin/contacts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, ...m.patch }) })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Update failed"); return }
    closeForm()
    setNotice(`Updated ${c.facility_name}: added ${m.filled.join(", ")}.` + (m.kept.length ? ` Kept the existing ${m.kept.join(", ")} (the new one differed).` : ""))
    load()
  }

  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (!facility) { setError("Pick the listing this contact belongs to (search box at the top of the form), then save."); return }
    if (existingHere.length && !window.confirm(`${facility.name} already has ${existingHere.length === 1 ? "a contact" : existingHere.length + " contacts"}. Create another one anyway? (Cancel, then use "Update this contact" to add to the existing one.)`)) return
    const r = await fetch("/api/admin/contacts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, facility_id: facility.id }) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) { setError(d?.error || "Could not save"); return }
    closeForm(); setNotice(""); load()
  }

  async function setProfile(c: Contact, mode: "full" | "basic") {
    const ask = mode === "basic"
      ? `Limit ${c.facility_name} to a basic profile? The public page will keep its name, place and production facts, and hide the website, phone, map link, brands, ratings and story text. You can restore it any time.`
      : `Restore the full public profile for ${c.facility_name}?`
    if (!window.confirm(ask)) return
    const r = await fetch("/api/admin/facility-profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ facility_id: c.facility_id, profile_mode: mode }) })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Could not change the profile"); return }
    setError(""); load()
  }

  async function remove(c: Contact) {
    if (!window.confirm(`Delete the contact for ${c.facility_name}? This cannot be undone.`)) return
    const r = await fetch(`/api/admin/contacts?id=${c.id}`, { method: "DELETE" })
    if (!r.ok) { const d = await r.json().catch(() => ({})); setError(d?.error || "Delete failed"); return }
    load()
  }

  async function draftFor(key: number, notes: string | null | undefined, apply: (d: { es: string; en: string }) => void) {
    const src = hookSource(notes)
    if (!src) { setError("No story hook saved in the notes yet. Type the hook sentences by hand."); return }
    setDrafting(key); setError("")
    try { apply(await draftHook(src)) } catch (e: any) { setError(e.message) } finally { setDrafting(null) }
  }

  function copy(id: number, value: string) {
    navigator.clipboard?.writeText(value).then(() => { setCopied(id); setTimeout(() => setCopied(null), 1500) }).catch(() => {})
  }

  function copyInvite(c: Contact) {
    const inv = buildInvite(lang, channel, { facilityName: c.facility_name, slug: c.facility_slug, ownerName: c.owner_name, hook: lang === "es" ? c.invite_hook_es : c.invite_hook_en })
    const text = inv.subject ? `Subject: ${inv.subject}\n\n${inv.body}` : inv.body
    navigator.clipboard?.writeText(text).then(() => { setCopied(-c.id); setTimeout(() => setCopied(null), 1500) }).catch(() => {})
  }

  const count = (k: string) => items.filter(i => i.outreach_status === k).length
  const shown = filter === "all" ? items : items.filter(i => i.outreach_status === filter)

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-serif text-stone-100">Contacts</h1>
          <p className="text-stone-500 text-sm">Private outreach list. Business contact points only. Not shown on the public site.</p>
        </div>
        <button onClick={() => setAdding(a => !a)} className="text-sm border border-amber-600 text-amber-500 px-3 py-2 hover:bg-amber-600/10">{adding ? "Cancel" : "+ Add contact"}</button>
      </div>

      {notice && <p className="mb-4 text-sm text-green-400 border border-green-900 bg-green-950/30 px-3 py-2">{notice}</p>}
      {error && <p className="mb-4 text-sm text-red-400 border border-red-900 bg-red-950/30 px-3 py-2">{error}</p>}

      {adding && (
        <form onSubmit={create} className="mb-6 border border-[#1e1e1e] bg-[#0a0a0a] p-5 space-y-3">
          <FacilityPicker value={facility} onPick={setFacility} />
          {existingHere.length > 0 && (
            <div className="border border-amber-700 bg-amber-950/20 p-3 text-xs space-y-2">
              <p className="text-amber-400">{facility?.name} already has {existingHere.length === 1 ? "a contact" : `${existingHere.length} contacts`}. Add these values to it instead of making a duplicate. Blanks are filled and nothing existing is overwritten.</p>
              <div className="flex flex-wrap gap-2">
                {existingHere.map(c => (
                  <button key={c.id} type="button" onClick={() => updateExisting(c)} className="border border-amber-600 text-amber-400 px-3 py-1 hover:bg-amber-600/10">Update this contact{c.owner_name ? ` (${c.owner_name.split(",")[0]})` : ` #${c.id}`}</button>
                ))}
              </div>
            </div>
          )}
          {sugg && (
            <div className="border border-[#2a2a2a] bg-[#0f0f0f] p-3 text-xs space-y-2">
              <p className="text-stone-400">Findings from the lead &ldquo;{sugg.title}&rdquo;. Click a value to put it in the form. Green: its quote was found on the page. Amber: unverified, open the source first.</p>
              <div className="flex flex-wrap gap-2">
                {sugg.findings.filter(f => APPLY_FIELDS[f.field]).map((f, i) => (
                  <span key={i} className="inline-flex items-center gap-1">
                    <button type="button" onClick={() => setForm(prev => applyFinding(prev, f))} title={f.quote} className={`px-2 py-1 border text-left ${f.verified ? "border-green-800 text-green-400" : "border-yellow-800 text-yellow-500"}`}>{APPLY_FIELDS[f.field]}: {f.value}</button>
                    {/^https?:\/\//i.test(f.source_url) && <a href={f.source_url} target="_blank" rel="noopener noreferrer" className="text-amber-500" title="Open the source page">↗</a>}
                  </span>
                ))}
              </div>
            </div>
          )}
          <input value={form.owner_name} onChange={e => setForm({ ...form, owner_name: e.target.value })} placeholder="Owner or maestro name (as they show it publicly)" className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.facebook_url} onChange={e => setForm({ ...form, facebook_url: e.target.value })} placeholder="Facebook page or profile link" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
            <input value={form.instagram_handle} onChange={e => setForm({ ...form, instagram_handle: e.target.value })} placeholder="Instagram handle" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
            <input value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} placeholder="Business email" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
            <input value={form.whatsapp} onChange={e => setForm({ ...form, whatsapp: e.target.value })} placeholder="WhatsApp (business)" className="bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          </div>
          <div className="border border-[#2a2a2a] bg-[#0f0f0f] p-3 space-y-2">
            <div className="flex items-center justify-between gap-3 text-xs text-stone-400">
              <span>Invite hook: one personal sentence added to the invite text, in each language.</span>
              <button type="button" disabled={drafting === 0} onClick={() => draftFor(0, form.notes, d => setForm(p => ({ ...p, invite_hook_es: d.es, invite_hook_en: d.en })))} className="shrink-0 border border-[#2a2a2a] text-stone-300 px-3 py-1 hover:border-amber-500 hover:text-amber-500 disabled:opacity-50">{drafting === 0 ? "Drafting…" : "Draft from story hook"}</button>
            </div>
            <textarea value={form.invite_hook_es} onChange={e => setForm({ ...form, invite_hook_es: e.target.value })} placeholder="Español: p. ej. Me llamó la atención su historia…" rows={2} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
            <textarea value={form.invite_hook_en} onChange={e => setForm({ ...form, invite_hook_en: e.target.value })} placeholder="English: e.g. Your story stood out to me…" rows={2} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          </div>
          <select value={form.contact_source} onChange={e => setForm({ ...form, contact_source: e.target.value })} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm">
            {SOURCES.map(s => <option key={s.key} value={s.key}>Found via: {s.label}</option>)}
          </select>
          <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Notes (how you connected, what they said)" rows={3} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-200 px-3 py-2 text-sm" />
          <button className="bg-amber-600 text-black text-sm px-4 py-2">Save contact</button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs text-stone-400">
        <span>Invite text:</span>
        {(["es", "en"] as Lang[]).map(l => <button key={l} onClick={() => setLang(l)} className={`px-2 py-1 border ${lang === l ? "border-amber-600 text-amber-500" : "border-[#2a2a2a] text-stone-500"}`}>{l === "es" ? "Español" : "English"}</button>)}
        {(["facebook", "email"] as Channel[]).map(ch => <button key={ch} onClick={() => setChannel(ch)} className={`px-2 py-1 border ${channel === ch ? "border-amber-600 text-amber-500" : "border-[#2a2a2a] text-stone-500"}`}>{ch === "facebook" ? "Facebook / DM" : "Email"}</button>)}
      </div>
      <div className="flex flex-wrap gap-2 mb-5 text-xs">
        {[{ key: "all", label: `All (${items.length})` }, ...OUTREACH.map(o => ({ key: o.key, label: `${o.label} (${count(o.key)})` }))].map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)} className={`px-3 py-1 border ${filter === t.key ? "border-amber-500 text-amber-500" : "border-[#2a2a2a] text-stone-500 hover:text-stone-300"}`}>{t.label}</button>
        ))}
      </div>

      {loading ? <p className="text-stone-600 text-sm animate-pulse">Loading…</p> : shown.length === 0 ? (
        <div className="border border-[#1e1e1e] bg-[#0a0a0a] p-8 text-center text-stone-500 text-sm">No contacts here yet.</div>
      ) : (
        <div className="space-y-3">
          {shown.map(c => (
            <div key={c.id} className="border border-[#1e1e1e] bg-[#0a0a0a] p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-stone-100 font-medium">{c.facility_name}</p>
                  <p className="text-stone-500 text-xs mt-1">{c.municipality}, {c.state}{c.owner_name && <> · {c.owner_name}</>}</p>
                </div>
                <span className="shrink-0 flex items-center gap-2">
                  {c.profile_mode === "basic" && <span className="text-xs px-2 py-1 border border-purple-800 text-purple-400" title="Public page shows only name, place and production facts">Basic profile</span>}
                  <span className={`text-xs px-2 py-1 border ${badge[c.outreach_status] || "border-stone-700 text-stone-500"}`}>{OUTREACH.find(o => o.key === c.outreach_status)?.label || c.outreach_status}</span>
                </span>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm mt-3">
                {c.facebook_url && <a href={c.facebook_url} target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">Facebook ↗</a>}
                {c.instagram_handle && <a href={`https://www.instagram.com/${c.instagram_handle}/`} target="_blank" rel="noopener noreferrer" className="text-amber-500 hover:underline">@{c.instagram_handle} ↗</a>}
                {c.contact_email && <button onClick={() => copy(c.id, c.contact_email!)} className="text-stone-300 hover:text-amber-500">{c.contact_email} <span className="text-stone-600 text-xs">{copied === c.id ? "copied" : "copy"}</span></button>}
                {c.whatsapp && <span className="text-stone-400">WhatsApp {c.whatsapp}</span>}
              </div>
              <p className="text-stone-600 text-xs mt-2">
                {SOURCES.find(s => s.key === c.contact_source)?.label || c.contact_source || "source not recorded"}
                {c.last_contacted_at && <> · last contacted {new Date(c.last_contacted_at).toLocaleDateString("en-US")}</>}
              </p>

              <textarea defaultValue={c.notes || ""} onBlur={e => { if (e.target.value !== (c.notes || "")) patch(c.id, { notes: e.target.value }) }} placeholder="Notes" rows={2} className="w-full mt-3 bg-[#111] border border-[#2a2a2a] text-stone-300 px-3 py-2 text-sm" />

              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs text-stone-500">
                  <span>Invite hook (added to the invite text)</span>
                  <button disabled={drafting === c.id || !hookSource(c.notes)} title={hookSource(c.notes) ? "Draft both sentences from the story hook in the notes" : "No “Story hook:” line in the notes"} onClick={() => draftFor(c.id, c.notes, d => patch(c.id, { invite_hook_es: d.es, invite_hook_en: d.en }))} className="border border-[#2a2a2a] text-stone-300 px-3 py-1 hover:border-amber-500 hover:text-amber-500 disabled:opacity-40">{drafting === c.id ? "Drafting…" : "Draft from story hook"}</button>
                </div>
                <textarea key={`es${c.id}${c.invite_hook_es}`} defaultValue={c.invite_hook_es || ""} onBlur={e => { if (e.target.value !== (c.invite_hook_es || "")) patch(c.id, { invite_hook_es: e.target.value }) }} placeholder="Español" rows={2} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-300 px-3 py-2 text-sm" />
                <textarea key={`en${c.id}${c.invite_hook_en}`} defaultValue={c.invite_hook_en || ""} onBlur={e => { if (e.target.value !== (c.invite_hook_en || "")) patch(c.id, { invite_hook_en: e.target.value }) }} placeholder="English" rows={2} className="w-full bg-[#111] border border-[#2a2a2a] text-stone-300 px-3 py-2 text-sm" />
              </div>

              <VerifyControl key={`v${c.id}${c.verified_level}`} facilityId={Number(c.facility_id)} level={c.verified_level} at={c.verified_at} note={c.verified_note} onSaved={load} onError={setError} />

              <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                <button onClick={() => copyInvite(c)} disabled={c.outreach_status === "do_not_contact"} title={c.outreach_status === "do_not_contact" ? "Marked do not contact" : "Copy invitation text"} className="border border-stone-600 text-stone-300 px-3 py-1 hover:border-amber-600 hover:text-amber-500 disabled:opacity-40 disabled:cursor-not-allowed">{copied === -c.id ? "Copied" : "Copy invite"}</button>
                <button onClick={() => patch(c.id, { action: "mark_contacted" })} className="border border-amber-600 text-amber-500 px-3 py-1 hover:bg-amber-600/10">Mark contacted today</button>
                <select value={c.outreach_status} onChange={e => patch(c.id, { outreach_status: e.target.value })} className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1">
                  {OUTREACH.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
                </select>
                <select value={c.consent_status} onChange={e => patch(c.id, { consent_status: e.target.value })} className="bg-[#111] border border-[#2a2a2a] text-stone-300 px-2 py-1">
                  {CONSENT.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
                </select>
                <button onClick={() => setProfile(c, c.profile_mode === "basic" ? "full" : "basic")} className="border border-[#2a2a2a] text-stone-400 px-3 py-1 hover:border-purple-600 hover:text-purple-400">{c.profile_mode === "basic" ? "Restore full profile" : "Limit to basic profile"}</button>
                <button onClick={() => remove(c)} className="ml-auto text-stone-600 hover:text-red-400">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
