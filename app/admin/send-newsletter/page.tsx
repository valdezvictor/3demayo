"use client"
import { useCallback, useEffect, useRef, useState } from "react"

interface Sent { id: number; subject: string; status: string; recipients: number; created_at: string; sent: number; failed: number; pending: number }
interface Info { active: number; eligible: number; by_source: { source: string; n: number }[]; sends: Sent[]; ready: boolean; mail: boolean; postal: boolean; max: number }
const inp = "bg-[#111] border border-[#2a2a2a] text-stone-200 px-2 py-1 text-sm w-full"
const KEY = "dm_newsletter_draft"

export default function SendNewsletter() {
  const [info, setInfo] = useState<Info | null>(null), [err, setErr] = useState(""), [msg, setMsg] = useState("")
  const [subject, setSubject] = useState(""), [body, setBody] = useState(""), [testTo, setTestTo] = useState(""), [preview, setPreview] = useState("")
  const [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(""), [run, setRun] = useState<{ id: number; left: number; failed: number } | null>(null)
  const stop = useRef(false)

  const load = useCallback(async () => { const r = await fetch("/api/admin/newsletter-send"); if (r.ok) setInfo(await r.json()); else setErr("Could not load") }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d) { setSubject(d.subject || ""); setBody(d.body || "") } } catch { /* */ } }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ subject, body })) } catch { /* */ } }, [subject, body])

  async function post(payload: object) {
    const r = await fetch("/api/admin/newsletter-send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d?.error || "Failed"); return d
  }
  async function doPreview() { setErr(""); setMsg(""); setBusy("preview"); try { setPreview((await post({ action: "preview", subject, body })).html) } catch (e: any) { setErr(e.message) } finally { setBusy("") } }
  async function doTest() {
    setErr(""); setMsg(""); setBusy("test")
    try { const d = await post({ action: "test", subject, body, to: testTo }); setMsg(`Test sent to ${testTo}. ${d.headers ? "Unsubscribe headers included." : "Sent without unsubscribe headers (the server role may not allow raw mail); the footer link still works."} Check how it looks, and click the unsubscribe link only if you want that address off the list.`) }
    catch (e: any) { setErr(e.message) } finally { setBusy("") }
  }
  async function drive(id: number) {
    stop.current = false; let failed = 0
    for (let i = 0; i < 200 && !stop.current; i++) {
      const d = await post({ action: "process", id }); failed += d.failed || 0
      setRun({ id, left: d.left ?? 0, failed }); if (d.done) break
    }
    setBusy(""); setRun(null); setMsg(stop.current ? "Paused. Open it again from Past sends to continue." : "Finished."); load()
  }
  async function doSend() {
    setErr(""); setMsg(""); setBusy("send"); setConfirm(false)
    try { const d = await post({ action: "send", subject, body }); setRun({ id: d.id, left: d.recipients, failed: 0 }); await drive(d.id) } catch (e: any) { setErr(e.message); setBusy("") }
  }
  async function resume(id: number) { setErr(""); setMsg(""); setBusy("send"); try { await drive(id) } catch (e: any) { setErr(e.message); setBusy("") } }
  async function cancel(id: number) { await post({ action: "cancel", id }).catch(() => {}); load() }

  const ready = info?.ready, can = !!subject.trim() && !!body.trim() && !busy
  return (
    <div className="p-6 max-w-4xl">
      <h1 className="text-xl text-stone-100">Newsletter</h1>
      <p className="text-stone-500 text-sm mt-1">Write one message and send it to everyone who subscribed and has not unsubscribed. Every email carries your postal address and an unsubscribe link.</p>
      {info && !ready && <p className="mt-3 border border-amber-700 bg-[#14110a] p-3 text-sm text-amber-300">Sending is off: {[!info.mail && "MAIL_FROM is not set", !info.postal && "INVITE_POSTAL_ADDRESS is not set"].filter(Boolean).join(" and ")}. You can still write and preview.</p>}
      {info && <div className="mt-4 border border-[#2a2a2a] bg-[#0d0d0d] p-3 text-sm text-stone-300">
        <p><span className="text-2xl text-stone-100 mr-2">{info.eligible}</span>will receive it <span className="text-stone-500">({info.active} active subscribers{info.active !== info.eligible ? `, ${info.active - info.eligible} left out: opted out of all email or invalid` : ""})</span></p>
        <p className="text-xs text-stone-500 mt-1">Where they signed up: {info.by_source.map(s => `${s.source} ${s.n}`).join(" · ") || "—"}</p></div>}

      <label className="block text-xs text-stone-400 mt-5">Subject</label>
      <input className={inp} maxLength={150} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Novedades de 3deMayo: …" />
      <label className="block text-xs text-stone-400 mt-3">Message</label>
      <textarea className={`${inp} font-mono`} rows={14} maxLength={20000} value={body} onChange={e => setBody(e.target.value)} placeholder={"Hola,\n\n# Un título\n\nUn párrafo con [un enlace](https://3demayo.com/marcas) y **negritas**.\n\n- un punto\n- otro punto"} />
      <p className="text-xs text-stone-600 mt-1">Blank line = new paragraph · “# ” starts a heading · “- ” starts a list · [text](https://…) or a plain https:// address becomes a link · **bold**. Your draft is kept in this browser.</p>

      <div className="mt-3 flex flex-wrap gap-2 items-center">
        <button onClick={doPreview} disabled={!can} className="border border-stone-600 text-stone-300 px-3 py-1 text-sm disabled:opacity-40">Preview</button>
        <input className={`${inp} max-w-[16rem]`} placeholder="send a test to…" value={testTo} onChange={e => setTestTo(e.target.value)} />
        <button onClick={doTest} disabled={!can || !ready || !testTo} className="border border-stone-600 text-stone-300 px-3 py-1 text-sm disabled:opacity-40">{busy === "test" ? "Sending…" : "Send test"}</button>
      </div>
      {err && <p className="text-red-400 text-sm mt-3">{err}</p>}{msg && <p className="text-green-400 text-sm mt-3">{msg}</p>}
      {preview && <iframe title="Preview" sandbox="" srcDoc={`<body style="background:#fff;margin:1rem">${preview}</body>`} className="mt-3 w-full bg-white border border-[#2a2a2a]" style={{ height: 420 }} />}

      <div className="mt-6 border-t border-[#2a2a2a] pt-4">
        {run ? <div><p className="text-sm text-amber-300">Sending… {run.left} left{run.failed ? ` · ${run.failed} failed` : ""}. Keep this tab open.</p><button onClick={() => { stop.current = true }} className="mt-2 border border-stone-600 text-stone-300 px-3 py-1 text-xs">Pause</button></div>
          : !confirm ? <button onClick={() => setConfirm(true)} disabled={!can || !ready || !info || info.eligible === 0} className="bg-amber-600 text-black px-4 py-2 text-sm disabled:opacity-40">Send to everyone…</button>
          : <div className="text-sm text-stone-200"><p>Send “{subject}” to <b>{info?.eligible}</b> people now? This cannot be undone. Send yourself a test first if you have not.</p>
              <div className="mt-2 flex gap-2"><button onClick={doSend} className="bg-amber-600 text-black px-4 py-2 text-sm">Yes, send to {info?.eligible}</button><button onClick={() => setConfirm(false)} className="border border-stone-600 text-stone-300 px-3 py-2 text-sm">Cancel</button></div></div>}
      </div>

      {info && info.sends.length > 0 && <div className="mt-8"><h2 className="text-stone-100">Past sends</h2>
        <table className="mt-2 text-xs w-full"><thead><tr className="text-stone-600 text-left"><td>Date</td><td>Subject</td><td>Sent</td><td>Failed</td><td>Left</td><td></td></tr></thead><tbody>
          {info.sends.map(s => <tr key={s.id} className="border-t border-[#1a1a1a] text-stone-400"><td className="py-1 pr-2 whitespace-nowrap">{new Date(s.created_at).toISOString().slice(0, 10)}</td><td className="pr-2">{s.subject}</td><td>{s.sent}</td><td className={s.failed ? "text-red-400" : ""}>{s.failed}</td><td>{s.pending}</td>
            <td>{s.status === "sending" ? <><button className="text-amber-400 mr-2" disabled={!!busy} onClick={() => resume(s.id)}>continue</button><button className="text-red-400" onClick={() => cancel(s.id)}>cancel</button></> : s.status}</td></tr>)}
        </tbody></table></div>}
    </div>
  )
}
