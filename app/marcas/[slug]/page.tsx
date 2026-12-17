import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BRAND_CSS, TYPE_ES, TYPE_LEAD, LEVEL_ES, safeUrl } from "../styles"
import type { BrandPublic } from "@/lib/brandsPublic"

async function load(slug: string): Promise<BrandPublic | null> {
  try {
    const base = process.env.NODE_ENV === "production" ? "http://localhost:3003" : "http://localhost:3000"
    const res = await fetch(`${base}/api/marcas/${encodeURIComponent(slug)}`, { next: { revalidate: 600 } })
    return res.ok ? await res.json() : null
  } catch { return null }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const b = await load(params.slug)
  if (!b) return { title: "Marca no encontrada | 3deMayo" }
  const where = b.palenques.slice(0, 2).map(p => `${p.municipality}, ${p.state}`).join(" · ")
  return { title: `${b.brand_name}: el palenque detrás de la marca | 3deMayo`, description: `${b.brand_name}${where ? ` se elabora en ${where}` : ""}. Palenque, maestro y lo que se ha verificado.` }
}

export default async function MarcaPage({ params }: { params: { slug: string } }) {
  const b = await load(params.slug)
  if (!b) notFound()
  const site = safeUrl(b.website_url), fb = safeUrl(b.facebook_url), ig = safeUrl(b.instagram_url)
  return (
    <div suppressHydrationWarning>
      <style>{BRAND_CSS}</style>
      <header className="hero"><div className="wrap">
        <p className="bc"><Link href="/">3deMayo</Link> / <Link href="/marcas">Marcas</Link> / {b.brand_name}</p>
        <h1>{b.brand_name}</h1>
        {b.brand_type && TYPE_ES[b.brand_type] && <div><span className="tag">{TYPE_ES[b.brand_type]}</span>{b.is_women_led ? <span className="tag" style={{ marginLeft: ".4rem" }}>Liderada por mujeres</span> : null}</div>}
        {b.brand_type && TYPE_LEAD[b.brand_type] && <p className="lead">{TYPE_LEAD[b.brand_type]}</p>}
        {(site || fb || ig) && <p className="ext" style={{ marginTop: "1rem" }}>
          {site && <a href={site} target="_blank" rel="noopener noreferrer">Sitio de la marca ↗</a>}
          {fb && <a href={fb} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
          {ig && <a href={ig} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
        </p>}
      </div></header>
      <main className="wrap"><section className="sec">
        <h2>{b.palenques.length === 1 ? "Palenque" : "Palenques"}</h2>
        {b.palenques.map(p => {
          const src = safeUrl(p.source_url)
          return (
            <div className="row" key={p.slug}>
              <div style={{ minWidth: 0 }}>
                <Link href={`/palenques/${p.slug}`}>{p.name}</Link>
                <p className="muted">{p.municipality}, {p.state}{p.maestro_name ? ` · Maestro/a: ${p.maestro_name}` : ""}{p.expressions && p.expressions.length ? ` · ${p.expressions.join(", ")}` : ""}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                {LEVEL_ES[p.link_level] && <span className="lvl">{LEVEL_ES[p.link_level]}</span>}
                {src && <p className="muted"><a href={src} target="_blank" rel="noopener noreferrer" style={{ color: "var(--gold-m)", fontSize: ".8rem" }}>Fuente ↗</a></p>}
              </div>
            </div>
          )
        })}
      </section></main>
    </div>
  )
}
