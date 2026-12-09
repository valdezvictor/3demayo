import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Palenques Poblanos | 3deMayo',
  description: 'Directorio técnico de los productores de mezcal artesanal y ancestral del estado de Puebla.',
  openGraph: {
    title: 'Palenques Poblanos | 3deMayo',
    description: 'Directorio de palenques mezcaleros del estado de Puebla — taxonomía, terroir, circuitos.',
  },
}

export default function PalenquesPoblanosLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
