import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BRAND_CSS, TYPE_ES, TYPE_LEAD, LEVEL_ES, safeUrl } from "../styles"
import type { BrandPublic } from "@/lib/brandsPublic"
import { isMember } from "@/lib/member"
import { GatedLink } from "../Gate"
import SaveButton from "../../components/SaveButton"
import JsonLd from "../../components/JsonLd"

async function load(slug: string): Promise<BrandPublic | null> {
  try {
    const base = process.env.NODE_ENV === "production" ? "http://localhost:3003" : "http://localhost:3000"
    const res = await fetch(`${base}/api/marcas/${encodeURIComponent(slug)}`, { next: { revalidate: 600 } })
    return res.ok ? await res.json() : null
  } catch { return null }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await load((await params).slug)
  if (!b) return { title: "Marca no encontrada | 3deMayo" }
  const where = b.palenques.slice(0, 2).map(p => `${p.municipality}, ${p.state}`).join(" · ")
  return { title: `${b.brand_name}: el palenque detrás de la marca | 3deMayo`, description: `${b.brand_name}${where ? ` se elabora en ${where}` : ""}. Palenque, maestro y lo que se ha verificado.` }
}

export default async function MarcaPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await load((await params).slug)
  if (!b) notFound()
  const member = isMember()
  const site = safeUrl(b.website_url), fb = safeUrl(b.facebook_url), ig = safeUrl(b.instagram_url)
  const SITE = (process.env.SITE_URL || "https://3demayo.com").replace(/\/$/, "")
  // Only public facts. No brand website or social links here: those are for members.
  const ld = [
    { "@context": "https://schema.org", "@type": "Brand", name: b.brand_name, url: `${SITE}/marcas/${b.brand_slug}`, ...(b.description_es ? { description: b.description_es.slice(0, 500) } : {}), inLanguage: "es" },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "3deMayo", item: SITE },
      { "@type": "ListItem", position: 2, name: "Marcas", item: `${SITE}/marcas` },
      { "@type": "ListItem", position: 3, name: b.brand_name, item: `${SITE}/marcas/${b.brand_slug}` } ] },
  ]
  return (
    <div suppressHydrationWarning>
      <JsonLd data={ld} />
      <style dangerouslySetInnerHTML={{ __html: BRAND_CSS }} />
      <header className="hero"><div className="wrap">
        <p className="bc"><Link href="/">3deMayo</Link> / <Link href="/marcas">Marcas</Link> / {b.brand_name}</p>
        <h1>{b.brand_name}</h1>
        <SaveButton kind="brand" slug={b.brand_slug} />
        {b.brand_type && TYPE_ES[b.brand_type] && <div><span className="tag">{TYPE_ES[b.brand_type]}</span>{b.is_women_led ? <span className="tag" style={{ marginLeft: ".4rem" }}>Liderada por mujeres</span> : null}</div>}
        {b.brand_type && TYPE_LEAD[b.brand_type] && <p className="lead">{TYPE_LEAD[b.brand_type]}</p>}
        {(site || fb || ig) && <p className="ext" style={{ marginTop: "1rem" }}>
          {site && <GatedLink member={member} href={member ? site : null} label="Sitio de la marca ↗" />}
          {fb && <GatedLink member={member} href={member ? fb : null} label="Facebook ↗" />}
          {ig && <GatedLink member={member} href={member ? ig : null} label="Instagram ↗" />}
        </p>}
      </div></header>
      <main className="wrap">
        {b.description_es && <section className="sec"><p style={{ whiteSpace: "pre-line" }}>{b.description_es}</p><p className="muted">Texto enviado por la marca y revisado por 3deMayo.</p></section>}
        <section className="sec">
        <h2>{b.palenques.length === 1 ? "Palenque" : "Palenques"}</h2>
        {b.palenques.length === 0 && <p className="muted">Productor aún no confirmado. Todavía no hay una fuente que nombre el palenque donde se elabora esta marca; lo publicaremos cuando se verifique.</p>}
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
                {src && <p className="muted"><GatedLink member={member} href={member ? src : null} label="Fuente ↗" style={{ fontSize: ".8rem" }} /></p>}
              </div>
            </div>
          )
        })}
      </section>
      {b.expressions && b.expressions.length > 0 && (
        <section className="sec">
          <h2>{b.expressions.length === 1 ? "Expresión" : "Expresiones"}</h2>
          <div className="grid" style={{ padding: 0 }}>
            {b.expressions.map(x => {
              const age = x.age_min != null && x.age_max != null ? (x.age_min === x.age_max ? `${x.age_min} años` : `${x.age_min}–${x.age_max} años`) : x.age_min != null ? `${x.age_min}+ años` : null
              const facts = [x.species && x.species.length ? x.species.join(", ") : null, age ? `agave de ${age}` : null, x.abv != null ? `${x.abv}% alc. vol.` : null].filter(Boolean)
              const src = safeUrl(x.source_url)
              return (
                <div className="card" key={x.id}>
                  {x.image_url
                    ? <img src={x.image_url} alt={x.image_alt || x.name} loading="lazy" width={300} height={380} style={{ width: "100%", height: "auto", maxHeight: 380, objectFit: "contain", background: "#0d0c09", borderRadius: 6 }} />
                    : <div className="ph" aria-hidden="true">{x.name.slice(0, 1)}</div>}
                  <p style={{ fontSize: "1.05rem", marginTop: ".75rem" }}>{x.name}</p>
                  {facts.length > 0 && <p className="muted">{facts.join(" · ")}</p>}
                  {x.palenque_slug && <p className="muted">Palenque: <Link href={`/palenques/${x.palenque_slug}`} style={{ color: "var(--gold-m)" }}>{x.palenque_name}</Link></p>}
                  {x.image_url && <p className="muted" style={{ fontSize: ".72rem" }}>Foto: cortesía de {b.brand_name}</p>}
                  {src && <p className="muted"><GatedLink member={member} href={member ? src : null} label="Fuente ↗" style={{ fontSize: ".8rem" }} /></p>}
                </div>
              )
            })}
          </div>
        </section>
      )}
      <div className="claim-box"><p className="claim-eye">¿Es tu marca?</p><p className="claim-body">Reclama esta página y cuéntale al mundo tu historia: agaves, proceso y región. Revisamos cada solicitud antes de dar acceso.</p><a className="btn-claim" href={`/reclamar-marca?marca=${encodeURIComponent(b.brand_slug)}`}>✦ Reclamar esta marca</a></div>
      </main>
    </div>
  )
}
