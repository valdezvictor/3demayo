import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Guardianes del Agave | 3deMayo',
  description: 'Perfiles de los maestros mezcaleros que preservan las variedades silvestres de agave en México.',
  openGraph: {
    title: 'Guardianes del Agave | 3deMayo',
    description: 'Maestros mezcaleros que preservan el agave silvestre en México.',
  },
}

export default function GuardianesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
