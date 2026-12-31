import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: "DMS del Marqués — Artisanal Palenque | 3deMayo",
  description: "Artisanal mezcal palenque in Santa María Jalapa del Marqués, Oaxaca, on the Isthmus of Tehuantepec. Cultivated Espadín and wild agaves of the Isthmus.",
  openGraph: {
    title: "DMS del Marqués — Artisanal Palenque in Oaxaca",
    description: "Artisanal mezcal palenque on the Isthmus of Tehuantepec, Oaxaca.",
    type: "website",
    locale: "en_US",
    siteName: "3deMayo",
    url: "https://3demayo.com/en/palenques/dmsdelmarques",
  },
  alternates: {
    canonical: "https://3demayo.com/en/palenques/dmsdelmarques",
    languages: {
      es: "https://3demayo.com/palenques/dmsdelmarques",
      en: "https://3demayo.com/en/palenques/dmsdelmarques",
    },
  },
}

export default function DmsEnLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
