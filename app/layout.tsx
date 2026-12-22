import dynamic from "next/dynamic"
import Script from "next/script"
import type { Metadata } from 'next'
import './globals.css'
import { ClientShell } from './components/ClientShell'
import SiteFooter from './components/SiteFooter'
const ExitIntentPopup = dynamic(() => import('../components/ExitIntentPopup'), { ssr: false })
const StickyRegisterBar = dynamic(() => import('../components/StickyRegisterBar'), { ssr: false })

export const metadata: Metadata = {
  icons: {
    icon: '/favicon.svg',
    apple: '/apple-touch-icon.svg',
  },
  title: {
    default: '3 de Mayo — Mezcal Artesanal',
    template: '%s | 3 de Mayo',
  },
  description:
    'Mezcal artesanal de las 12 regiones certificadas de México. Palenques, maestras, variedades de agave y cultura mezcalera.',
  keywords: ['mezcal', 'mezcal artesanal', 'palenques', 'agave', 'NOM-070', 'mezcal oaxaca'],
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    alternateLocale: 'en_US',
    siteName: '3 de Mayo',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <head>
        {/* hreflang for SEO/AEO/GEO */}
        <link rel="alternate" hrefLang="es" href="https://www.3demayo.com/" />
        <link rel="alternate" hrefLang="en" href="https://www.3demayo.com/en" />
        <link rel="alternate" hrefLang="x-default" href="https://www.3demayo.com/" />
      </head>
      <body className="bg-[#080808] text-stone-100 font-sans antialiased">
        {/* ClientShell wraps client-only providers (LangContext) + SiteNav */}
        <ClientShell>
          {children}
          <SiteFooter />
          <ExitIntentPopup />
          <StickyRegisterBar />
        </ClientShell>
        {/* The script id must NOT be "clarity": an element with that id shadows window.clarity, so Clarity's stub is never installed and its tag throws "a[c] is not a function". */}
        {/* Analytics load after hydration through next/script. Injecting them by hand into <head> shifted React's head nodes and caused hydration errors #418/#423/#425. */}
        <Script id="ms-clarity" strategy="afterInteractive">{`
          (function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
          })(window, document, "clarity", "script", "z5xsssn5fn");
        `}</Script>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-QMF0X6JYTS" strategy="afterInteractive" />
        <Script id="ga4" strategy="afterInteractive">{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-QMF0X6JYTS');
        `}</Script>
      </body>
    </html>
  )
}
