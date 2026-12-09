import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Agave Silvestre | 3deMayo',
  description: 'El agave silvestre de México: guía de especies, regiones productoras, estado de conservación y la crisis del monocultivo.',
  openGraph: {
    title: 'Agave Silvestre | 3deMayo',
    description: 'El agave silvestre de México: guía de especies, regiones productoras y conservación.',
  },
}

export default function SilvestreLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
