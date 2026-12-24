'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import { useLang } from './LangContext'

interface Item { href: string; label: string }
interface Group { key: string; label: string; items: Item[] }

export function SiteNav() {
  const { lang, toggle, t } = useLang()
  const pathname = usePathname() ?? ''
  const [menuOpen, setMenuOpen] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [who, setWho] = useState<string>('')
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const barRef = useRef<HTMLDivElement | null>(null)
  const en = lang === 'en'

  const groups: Group[] = [
    { key: 'registro', label: t('Registro', 'Registry'), items: [
      { href: en ? '/en/palenques' : '/palenques', label: t('Palenques', 'Palenques') },
      { href: en ? '/en/marcas' : '/marcas',       label: t('Marcas', 'Brands') },
      { href: en ? '/en/maestras' : '/maestras',   label: t('Maestras', 'Maestras') },
      { href: en ? '/en/regiones' : '/regiones',   label: t('Regiones', 'Regions') },
    ] },
    { key: 'mesa', label: t('Mesa', 'Table'), items: [
      { href: en ? '/en/gastronomy' : '/gastronomy', label: t('Gastronomía', 'Gastronomy') },
      { href: '/cocktails', label: t('Coctelería', 'Cocktails') },
    ] },
    { key: 'agave', label: t('Agave', 'Agave'), items: [
      { href: '/agaves', label: t('Agaves', 'Agaves') },
      { href: '/silvestre', label: t('El Índice Silvestre', 'Silvestre Index') },
      { href: '/guardianes', label: t('Guardianes del Maguey', 'Guardians of Maguey') },
      { href: '/palenques-poblanos', label: t('Palenques Poblanos', 'Puebla Palenques') },
    ] },
    { key: 'historias', label: t('Historias', 'Stories'), items: [
      { href: '/blog', label: t('Blog', 'Blog') },
      { href: en ? '/en/documental' : '/documental', label: t('Documental', 'Documentary') },
    ] },
  ]

  useEffect(() => { setMounted(true); const m = document.cookie.match(/(?:^|; )dm_in=([^;]*)/); setWho(m ? m[1] : '') }, [pathname])
  useEffect(() => { setOpen(null); setMenuOpen(false) }, [pathname])
  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (barRef.current && !barRef.current.contains(e.target as Node)) setOpen(null) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }
    document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey) }
  }, [])

  const isActive = (href: string) => mounted && (pathname === href || pathname.startsWith(href + '/'))
  const groupActive = (g: Group) => g.items.some(i => isActive(i.href))
  const hold = () => { if (closeTimer.current) clearTimeout(closeTimer.current) }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#080808]/90 backdrop-blur-sm border-b border-stone-900">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo / wordmark */}
        <Link href={en ? '/en' : '/'} className="flex items-center gap-3 group">
          <span className="font-serif text-lg font-bold text-white group-hover:text-amber-400 transition-colors">3 de Mayo</span>
          <span className="hidden sm:block text-stone-600 text-xs font-mono tracking-widest uppercase">Mezcal</span>
        </Link>

        {/* Desktop nav: four grouped dropdowns */}
        <div ref={barRef} className="hidden lg:flex items-center gap-7">
          {groups.map(g => (
            <div
              key={g.key}
              className="relative"
              onMouseEnter={() => { hold(); setOpen(g.key) }}
              onMouseLeave={() => { closeTimer.current = setTimeout(() => setOpen(null), 250) }}
            >
              <button
                type="button"
                aria-haspopup="true"
                aria-expanded={open === g.key}
                onClick={() => setOpen(open === g.key ? null : g.key)}
                className={`text-sm transition-colors flex items-center gap-1 ${groupActive(g) ? 'text-amber-400 font-medium' : 'text-stone-400 hover:text-stone-200'}`}
              >
                {g.label}
                <svg className={`w-3 h-3 transition-transform ${open === g.key ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {open === g.key && (
                <div className="absolute top-full left-0 pt-2 w-56 z-50">
                  <div className="bg-[#0e0d0b] border border-stone-800 rounded shadow-xl py-1">
                    {g.items.map(({ href, label }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setOpen(null)}
                        className={`block px-4 py-2.5 text-sm transition-colors ${isActive(href) ? 'text-amber-400 font-medium bg-stone-900/50' : 'text-stone-400 hover:text-stone-200 hover:bg-stone-900/30'}`}
                      >
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right side: sign in + lang toggle + mobile menu */}
        <div className="flex items-center gap-4">
          <Link href={who === 'o' ? '/mi-marca' : who === 'm' ? '/cuenta' : '/login'} className="text-xs font-mono tracking-widest uppercase text-stone-400 hover:text-amber-400 transition-colors">
            {who === 'o' ? t('Mi marca', 'My brand') : who === 'm' ? t('Mi cuenta', 'My account') : t('Entrar', 'Sign in')}
          </Link>
          {(who === 'o' || who === 'm') && (
            <button
              type="button"
              onClick={async () => { try { await fetch(who === 'o' ? '/api/owner' : '/api/member', { method: 'DELETE' }) } finally { window.location.href = '/' } }}
              className="hidden sm:inline text-xs font-mono tracking-widest uppercase text-stone-500 hover:text-amber-400 transition-colors"
            >
              {t('Salir', 'Sign out')}
            </button>
          )}
          <button
            onClick={toggle}
            aria-label={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
            className="flex items-center gap-1 font-mono text-xs tracking-widest uppercase"
          >
            <span className={lang === 'es' ? 'text-amber-400 font-bold' : 'text-stone-600 hover:text-stone-400 transition-colors'}>ES</span>
            <span className="text-stone-800 mx-0.5 select-none">|</span>
            <span className={lang === 'en' ? 'text-amber-400 font-bold' : 'text-stone-600 hover:text-stone-400 transition-colors'}>EN</span>
          </button>

          <button
            className="lg:hidden text-stone-400 hover:text-stone-200 transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu: same four groups, always expanded */}
      {menuOpen && (
        <div className="lg:hidden border-t border-stone-900 bg-[#080808] max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="px-6 py-4 flex flex-col gap-4">
            {groups.map(g => (
              <div key={g.key}>
                <p className="text-xs font-mono tracking-widest uppercase text-stone-600 mb-1.5">{g.label}</p>
                {g.items.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className={`block text-sm py-1.5 pl-3 transition-colors ${isActive(href) ? 'text-amber-400 font-medium' : 'text-stone-400 hover:text-stone-200'}`}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </nav>
  )
}
