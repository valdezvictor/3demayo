'use client'
import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { usePathname } from 'next/navigation'

type Lang = 'es' | 'en'
interface LangContextType {
  lang: Lang
  toggle: () => void
  t: (es: string, en: string) => string
}

const LangContext = createContext<LangContextType>({
  lang: 'es',
  toggle: () => {},
  t: (es) => es,
})

export function LangProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? ''
  const [lang, setLang] = useState<Lang>('es')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setLang(pathname.startsWith('/en') ? 'en' : 'es')
    setMounted(true)
  }, [pathname])

  const toggle = () => {
    if (lang === 'es') {
      const enPath = pathname.startsWith('/en') ? pathname : '/en' + (pathname === '/' ? '' : pathname)
      window.location.href = enPath || '/en'
    } else {
      const esPath = pathname.replace(/^\/en/, '') || '/'
      window.location.href = esPath || '/'
    }
  }

  const t = (es: string, en: string) => lang === 'en' ? en : es

  return (
    <LangContext.Provider value={{ lang, toggle, t }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
