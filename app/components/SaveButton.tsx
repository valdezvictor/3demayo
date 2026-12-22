'use client'
import { useEffect, useState } from 'react'
import { useLang } from './LangContext'

// Save a palenque or brand to the member's shelf. Signed-out visitors are sent to /login and come back here.
export default function SaveButton({ kind, slug }: { kind: 'palenque' | 'brand'; slug: string }) {
  const { t } = useLang()
  const [state, setState] = useState<'load' | 'out' | 'saved' | 'unsaved'>('load'), [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    fetch('/api/member', { cache: 'no-store' }).then(async r => {
      if (!live) return
      if (!r.ok) return setState('out')
      const d = await r.json(); setState((d.favorites || []).some((f: any) => f.kind === kind && f.slug === slug) ? 'saved' : 'unsaved')
    }).catch(() => live && setState('out'))
    return () => { live = false }
  }, [kind, slug])
  async function click() {
    if (state === 'out') { window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname); return }
    if (busy || state === 'load') return
    setBusy(true)
    const r = await fetch('/api/member', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: state === 'saved' ? 'fav_remove' : 'fav_add', kind, slug }) })
    if (r.ok) setState(state === 'saved' ? 'unsaved' : 'saved'); else if (r.status === 401) setState('out')
    setBusy(false)
  }
  const saved = state === 'saved'
  return (
    <button type="button" onClick={click} disabled={busy} aria-pressed={saved}
      style={{ marginTop: '1rem', background: saved ? 'rgba(194,148,24,.18)' : 'transparent', color: saved ? '#f59e0b' : '#c8bfaa', border: '1px solid rgba(194,148,24,.45)', padding: '.45rem .9rem', fontSize: '.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>
      {saved ? '♥ ' + t('Guardado en tu estante', 'Saved to your shelf') : '♡ ' + t('Guardar en mi estante', 'Save to my shelf')}
    </button>
  )
}
