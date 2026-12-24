"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"

interface Palenque {
  id: number
  slug: string
  palenque_name: string
  production_method: string   // facility_type: palenque | fabrica | vinata
  municipality: string
  state: string
  country: string
  agave_species: string[]
  brand_labels: string[]
  crushing_method: string | string[] | null
  pit_fuel: string[]
  dom_included: boolean
  description_es: string
  description_en: string
  maestro_name: string        // production_note field
  website: string | null
  rating: number | null
  is_verified: boolean
  is_active: boolean
  google_maps_url: string | null
}

const STATES = [
  "Oaxaca", "Guerrero", "Puebla", "Durango",
  "San Luis Potosí", "Tamaulipas", "Zacatecas",
  "Michoacán", "Jalisco", "Hidalgo", "Chihuahua",
]

const FACILITY_TYPES: Record<string, string> = {
  palenque: "Palenque",
  fabrica:  "Fábrica",
  vinata:   "Vinata",
}

const METHOD_ICONS: Record<string, string> = {
  tahona: "🪨",
  mazo:   "🪵",
  molino: "⚙️",
  desgarradora: "⚙️",
}

export default function PalenquesPage() {
  const [items, setItems]       = useState<Palenque[]>([])
  const [total, setTotal]       = useState(0)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)

  const [activeState, setActiveState] = useState("")
  const [activeType,  setActiveType]  = useState("")
  const [search,      setSearch]      = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")

  // Arriving from the homepage search box: /palenques?q=...
  useEffect(() => {
    try { const q = new URLSearchParams(window.location.search).get("q"); if (q) { setSearch(q.slice(0, 80)); setDebouncedSearch(q.slice(0, 80)) } } catch {}
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const fetchData = useCallback(() => {
    const params = new URLSearchParams()
    if (activeState) params.set("state", activeState)
    if (activeType)  params.set("type",  activeType)
    if (debouncedSearch) params.set("search", debouncedSearch)

    setLoading(true)
    setError(null)
    fetch(`/api/palenques?${params.toString()}`)
      .then(r => r.json())
      .then(data => {
        setItems(data.items ?? [])
        setTotal(data.total ?? 0)
        setLoading(false)
      })
      .catch(err => {
        setError("No se pudo cargar la lista. Intenta de nuevo.")
        setLoading(false)
      })
  }, [activeState, activeType, debouncedSearch])

  useEffect(() => { fetchData() }, [fetchData])

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --bg: #0d0d0a; --bg-alt: #161410; --bg-card: #1a1714;
          --fg: #f0ebe0; --fg-mid: #c8bfaa; --fg-muted: #8a7f6e;
          --accent: #5a9e6e; --accent-warm: #d4924a; --accent-clay: #c05a44;
          --border: #2e2920; --border-soft: #252018;
          --tag-bg: #1a2e20; --tag-fg: #7ec894;
          --chip-bg: #1e1b16; --chip-active: #2d5a3d; --chip-active-fg: #a8d8b8;
          color-scheme: dark;
        }
        @media (prefers-color-scheme: light) {
          :root:not([data-theme="dark"]) {
            --bg: #f7f4ef; --bg-alt: #efebe3; --bg-card: #ffffff;
            --fg: #1a1612; --fg-mid: #4a4035; --fg-muted: #7a6e62;
            --accent: #2d5a3d; --accent-warm: #c47c35; --accent-clay: #8b3a2a;
            --border: #d4c9b8; --border-soft: #e8e0d4;
            --tag-bg: #e8f0eb; --tag-fg: #1e4a2c;
            --chip-bg: #f0ece4; --chip-active: #2d5a3d; --chip-active-fg: #fff;
            color-scheme: light;
          }
        }
        :root[data-theme="light"] {
          --bg: #f7f4ef; --bg-alt: #efebe3; --bg-card: #ffffff;
          --fg: #1a1612; --fg-mid: #4a4035; --fg-muted: #7a6e62;
          --accent: #2d5a3d; --accent-warm: #c47c35; --accent-clay: #8b3a2a;
          --border: #d4c9b8; --border-soft: #e8e0d4;
          --tag-bg: #e8f0eb; --tag-fg: #1e4a2c;
          --chip-bg: #f0ece4; --chip-active: #2d5a3d; --chip-active-fg: #fff;
          color-scheme: light;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); color: var(--fg); font-family: 'Inter', system-ui, sans-serif; }

        .page-wrap {
          max-width: 1200px; margin: 0 auto;
          padding: 2rem max(16px, env(safe-area-inset-left,0px));
          padding-right: max(16px, env(safe-area-inset-right,0px));
        }
        .page-header { margin-bottom: 2rem; }
        .page-header h1 {
          font-size: clamp(1.6rem, 4vw, 2.4rem);
          font-weight: 700; letter-spacing: -0.02em;
          color: var(--fg);
        }
        .page-header p { color: var(--fg-muted); margin-top: .4rem; font-size: .95rem; }

        .controls {
          display: flex; flex-wrap: wrap; gap: .75rem;
          margin-bottom: 1.5rem; align-items: center;
        }
        .search-input {
          flex: 1; min-width: 200px;
          background: var(--bg-card); border: 1px solid var(--border);
          color: var(--fg); padding: .55rem .9rem; border-radius: 8px;
          font-size: .9rem; outline: none;
        }
        .search-input:focus { border-color: var(--accent); }

        .chip-row { display: flex; flex-wrap: wrap; gap: .4rem; margin-bottom: 1.25rem; }
        .chip {
          padding: .35rem .85rem; border-radius: 20px; font-size: .82rem;
          cursor: pointer; border: 1px solid var(--border);
          background: var(--chip-bg); color: var(--fg-mid);
          transition: all .15s;
        }
        .chip.active {
          background: var(--chip-active); color: var(--chip-active-fg);
          border-color: var(--chip-active);
        }
        .chip:hover:not(.active) { border-color: var(--accent); color: var(--accent); }

        .count-line {
          font-size: .85rem; color: var(--fg-muted); margin-bottom: 1.25rem;
        }
        .count-line strong { color: var(--accent); }

        .grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.25rem;
        }

        .card {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: 12px; padding: 1.25rem;
          display: flex; flex-direction: column; gap: .7rem;
          text-decoration: none; color: inherit;
          transition: border-color .15s, transform .15s;
        }
        .card:hover { border-color: var(--accent); transform: translateY(-2px); }

        .card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: .5rem; }
        .card-name { font-weight: 600; font-size: 1rem; line-height: 1.3; }
        .ftype-badge {
          font-size: .72rem; padding: .2rem .55rem; border-radius: 10px;
          background: var(--tag-bg); color: var(--tag-fg);
          white-space: nowrap; flex-shrink: 0;
        }

        .card-location { font-size: .82rem; color: var(--fg-muted); }
        .card-location span { color: var(--fg-mid); }

        .card-desc {
          font-size: .83rem; color: var(--fg-muted);
          line-height: 1.5; display: -webkit-box;
          -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
        }

        .card-tags { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .2rem; }
        .tag {
          font-size: .72rem; padding: .18rem .5rem; border-radius: 8px;
          background: var(--bg-alt); color: var(--fg-muted);
          border: 1px solid var(--border-soft);
        }
        .tag.agave { background: var(--tag-bg); color: var(--tag-fg); }

        .card-footer {
          display: flex; justify-content: space-between; align-items: center;
          font-size: .78rem; color: var(--fg-muted); padding-top: .4rem;
          border-top: 1px solid var(--border-soft);
        }
        .maestro-line { font-style: italic; }
        .dom-badge {
          font-size: .7rem; padding: .15rem .45rem; border-radius: 6px;
          background: #1e3a28; color: #7ec894; border: 1px solid #2d5a3d;
        }

        .loading { text-align: center; padding: 4rem; color: var(--fg-muted); }
        .error-msg { color: var(--accent-clay); padding: 1rem; text-align: center; }
        .empty { text-align: center; padding: 4rem; color: var(--fg-muted); }
      ` }} />

      <div className="page-wrap">
        <div className="page-header" style={{ paddingTop: "3.5rem" }}>
          <h1>Palenques &amp; Fábricas</h1>
          <p>Destilerías certificadas bajo NOM-070 en las regiones mezcaleras de México</p>
        </div>

        {/* Search */}
        <div className="controls">
          <input
            className="search-input"
            type="search"
            placeholder="Buscar palenque, maestro, marca, agave…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* State filter */}
        <div className="chip-row">
          <button className={`chip${!activeState ? " active" : ""}`} onClick={() => setActiveState("")}>
            Todos los estados
          </button>
          {STATES.map(s => (
            <button
              key={s}
              className={`chip${activeState === s ? " active" : ""}`}
              onClick={() => setActiveState(activeState === s ? "" : s)}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Facility type filter */}
        <div className="chip-row">
          <button className={`chip${!activeType ? " active" : ""}`} onClick={() => setActiveType("")}>
            Todos los tipos
          </button>
          {Object.entries(FACILITY_TYPES).map(([k, v]) => (
            <button
              key={k}
              className={`chip${activeType === k ? " active" : ""}`}
              onClick={() => setActiveType(activeType === k ? "" : k)}
            >
              {v}
            </button>
          ))}
        </div>

        {!loading && !error && (
          <p className="count-line">
            <strong>{total}</strong> destilerías encontradas
            {activeState && <> en <strong>{activeState}</strong></>}
          </p>
        )}

        {loading && <div className="loading">Cargando destilerías…</div>}
        {error   && <div className="error-msg">{error}</div>}

        {!loading && !error && items.length === 0 && (
          <div className="empty">No se encontraron resultados para esta búsqueda.</div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="grid">
            {items.map(p => {
              // API returns text (e.g. "tahona"); older rows were arrays. Accept both.
              const method = Array.isArray(p.crushing_method) ? p.crushing_method[0] : p.crushing_method
              const methodIcon = method ? (METHOD_ICONS[method] ?? "🏭") : "🏭"
              const maestroLine = p.maestro_name ?? ""

              return (
                <Link key={p.slug} href={`/palenques/${p.slug}`} className="card">
                  <div className="card-top">
                    <span className="card-name">{p.palenque_name}</span>
                    <span className="ftype-badge">
                      {methodIcon} {FACILITY_TYPES[p.production_method] ?? p.production_method}
                    </span>
                  </div>

                  <div className="card-location">
                    <span>{p.municipality}</span> · {p.state}
                  </div>

                  {(p.description_es || p.description_en) && (
                    <p className="card-desc">{p.description_es || p.description_en}</p>
                  )}

                  {p.agave_species && p.agave_species.length > 0 && (
                    <div className="card-tags">
                      {p.agave_species.slice(0, 5).map(sp => (
                        <span key={sp} className="tag agave">{sp}</span>
                      ))}
                      {p.agave_species.length > 5 && (
                        <span className="tag">+{p.agave_species.length - 5}</span>
                      )}
                    </div>
                  )}

                  {p.brand_labels && p.brand_labels.length > 0 && (
                    <div className="card-tags">
                      {p.brand_labels.slice(0, 3).map(b => (
                        <span key={b} className="tag">{b}</span>
                      ))}
                      {p.brand_labels.length > 3 && (
                        <span className="tag">+{p.brand_labels.length - 3}</span>
                      )}
                    </div>
                  )}

                  <div className="card-footer">
                    <span className="maestro-line">{maestroLine}</span>
                    {p.dom_included && <span className="dom-badge">DOM</span>}
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
