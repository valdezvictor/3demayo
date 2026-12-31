import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: "DMS del Marqués — Palenque Artesanal en el Istmo de Tehuantepec | 3deMayo",
  description: "Palenque artesanal en Santa María Jalapa del Marqués, Oaxaca, en el Istmo de Tehuantepec. Fundador y director: William Velásquez. Espadín y agaves silvestres del Istmo.",
  keywords: ["DMS del Marqués", "mezcal artesanal", "Santa María Jalapa del Marqués", "William Velásquez", "Istmo de Tehuantepec", "palenque Oaxaca", "mezcal Oaxaca"],
  openGraph: {
    title: "DMS del Marqués — Mezcal artesanal del Istmo de Tehuantepec",
    description: "Palenque artesanal en Santa María Jalapa del Marqués, Oaxaca. Fundador: William Velásquez.",
    type: "website",
    locale: "es_MX",
    siteName: "3deMayo",
    url: "https://3demayo.com/palenques/dmsdelmarques",
  },
  alternates: {
    canonical: "https://3demayo.com/palenques/dmsdelmarques",
    languages: {
      es: "https://3demayo.com/palenques/dmsdelmarques",
      en: "https://3demayo.com/en/palenques/dmsdelmarques",
    },
  },
}

export default function DmsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
