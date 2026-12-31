import type { Metadata } from "next"
import Link from "next/link"
import { BRAND_CSS, TYPE_ES } from "./styles"
import type { BrandPublic } from "@/lib/brandsPublic"

export const metadata: Metadata = {
  title: "Marcas de mezcal y el palenque detrás de cada una | 3deMayo",
  description: "Busca una marca de mezcal y descubre qué palenque y qué maestro la elabora, de dónde viene y qué se ha verificado.",
}

const STATES = ["Aguascalientes", "Durango", "Estado de México", "Guanajuato", "Guerrero", "Michoacán", "Morelos", "Oaxaca", "Puebla", "San Luis Potosí", "Tamaulipas", "Zacatecas"]

async function load(q: string, state: string, type: string): Promise<{ total: number; items: BrandPublic[] } | null> {
  try {
    const base = process.env.NODE_ENV === "production" ? "http://localhost:3003" : "http://localhost:3000"
    const qs = new URLSearchParams()
    if (q) qs.set("q", q)
    if (state) qs.set("state", state)
    if (type) qs.set("type", type)
    const res = await fetch(`${base}/api/marcas?${qs}`, { cache: "no-store" })
    return res.ok ? await res.json() : null
  } catch { return null }
}

export default async function MarcasPage({ searchParams: sp }: { searchParams: Promise<{ q?: string; state?: string; type?: string }> }) {
  const searchParams = await sp
  const q = (searchParams.q || "").slice(0, 80)
  const state = STATES.includes(searchParams.state || "") ? searchParams.state! : ""
  const type = TYPE_ES[searchParams.type || ""] ? searchParams.type! : ""
  const data = await load(q, state, type)
  return (
    <div suppressHydrationWarning>
      <style dangerouslySetInnerHTML={{ __html: BRAND_CSS }} />
      <header className="hero"><div className="wrap">
        <p className="bc"><Link href="/">3deMayo</Link> / Marcas</p>
        <h1>Marcas de mezcal</h1>
        <p className="lead">Empieza por la botella que conoces. Cada marca enlaza al palenque y al maestro que la elabora, con lo que se ha podido verificar.</p>
        <form method="get" className="sbar" action="/marcas">
          <input name="q" defaultValue={q} placeholder="Marca, maestro, palenque o municipio" aria-label="Buscar marca" />
          <select name="state" defaultValue={state} aria-label="Estado"><option value="">Todos los estados</option>{STATES.map(s => <option key={s} value={s}>{s}</option>)}</select>
          <select name="type" defaultValue={type} aria-label="Tipo"><option value="">Todos los tipos</option>{Object.entries(TYPE_ES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button type="submit">Buscar</button>
        </form>
      </div></header>
      <main className="wrap">
        {!data ? <p className="empty">No se pudieron cargar las marcas. Intenta de nuevo en unos minutos.</p>
          : data.items.length === 0 ? <p className="empty">No hay marcas verificadas que coincidan{q ? ` con “${q}”` : ""}. Estamos agregando más cada semana.</p>
          : (
            <>
              <p className="muted" style={{ marginTop: "1.5rem" }}>{data.total} {data.total === 1 ? "marca" : "marcas"}</p>
              <div className="grid">
                {data.items.map(b => (
                  <div className="card" key={b.brand_slug}>
                    <Link className="t" href={`/marcas/${b.brand_slug}`}>{b.brand_name}</Link>
                    {b.brand_type && TYPE_ES[b.brand_type] && <div><span className="tag">{TYPE_ES[b.brand_type]}</span></div>}
                    <p className="muted">{b.palenques.length === 0 ? "Productor aún no confirmado" : null}{b.palenques.slice(0, 3).map(p => `${p.name} · ${p.municipality}, ${p.state}`).join(" — ")}{b.palenques.length > 3 ? ` y ${b.palenques.length - 3} más` : ""}</p>
                  </div>
                ))}
              </div>
            </>
          )}
      </main>
    </div>
  )
}
