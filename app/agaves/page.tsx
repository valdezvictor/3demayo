'use client'
// app/agaves/page.tsx
// 3demayo.com · Agave Registry Listing Page
// Design system: dark heritage — #080808, gold #c29418, Playfair Display + Inter

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useLang } from '../components/LangContext'

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface AgaveSummary {
  slug: string
  variant_name: string
  botanical_genus: string
  scientific_name: string | null
  taxonomic_complex: string | null
  record_type: string
  local_synonyms: string[] | null
  cultivation_status: string | null
  harvest_age_min: number | null
  harvest_age_max: number | null
  iucn_conservation_status: string | null
  primary_states: string[] | null
  gastronomy_category: string | null
  gastronomy_pairing_tags: string[] | null
  flavor_tags: string[] | null
  governing_nom: string | null
  distillation_passes: number | null
  saponin_risk: string | null
  market_share_pct: number | null
  description_es: string | null
  description_en: string | null
}

interface GastroBucket {
  bucket_id: string
  bucket_label_en: string
  bucket_label_es: string
  species_count: number
}

// ─────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────

const RECORD_TYPE_ORDER: Record<string, number> = {
  'Single Variant': 0,
  'Ensamble Blend': 1,
  'Non-Agave Spirit Species': 2,
}

// ─────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────

export default function AgavesPage() {
  const { lang } = useLang()
  const ES = lang === 'es'

  // ── State ──────────────────────────────────────────────────
  const [agaves, setAgaves] = useState<AgaveSummary[]>([])
  const [buckets, setBuckets] = useState<GastroBucket[]>([])
  const [groups, setGroups] = useState<string[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  // Filters
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [activeGroup, setActiveGroup] = useState<string | null>(null)
  const [silvestreOnly, setSilvestreOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  // ── Debounce search ────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  // ── Fetch ──────────────────────────────────────────────────
  const fetchAgaves = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (activeCategory) params.set('category', activeCategory)
    if (activeGroup) params.set('group', activeGroup)
    if (silvestreOnly) params.set('silvestre', 'true')
    if (debouncedSearch) params.set('search', debouncedSearch)

    const res = await fetch(`/api/agaves?${params}`)
    if (!res.ok) { setLoading(false); return }
    const data = await res.json()

    setAgaves(data.agaves ?? [])
    setTotal(data.total ?? 0)
    if (data.buckets) setBuckets(data.buckets)
    if (data.groups) setGroups(data.groups)
    setLoading(false)
  }, [activeCategory, activeGroup, silvestreOnly, debouncedSearch])

  useEffect(() => { fetchAgaves() }, [fetchAgaves])

  // ── Helpers ────────────────────────────────────────────────
  const clearFilters = () => {
    setActiveCategory(null)
    setActiveGroup(null)
    setSilvestreOnly(false)
    setSearch('')
  }

  const hasActiveFilters = activeCategory || activeGroup || silvestreOnly || debouncedSearch

  // Group agaves by taxonomic_complex for display
  const grouped = agaves.reduce<Record<string, AgaveSummary[]>>((acc, a) => {
    const key = a.taxonomic_complex ?? (a.record_type === 'Non-Agave Spirit Species' ? '— Sotol / Dasylirion —' : '— Sin clasificar —')
    if (!acc[key]) acc[key] = []
    acc[key].push(a)
    return acc
  }, {})

  const sortedKeys = Object.keys(grouped).sort((a, b) => {
    // Push special groups to bottom
    if (a.startsWith('—')) return 1
    if (b.startsWith('—')) return -1
    return a.localeCompare(b)
  })

  return (
    <main style={{ background: 'var(--color-black)', minHeight: '100vh', color: 'var(--color-text-primary)' }}>

      {/* ════════════════════════════════════
          HERO HEADER
      ════════════════════════════════════ */}
      <section style={styles.hero}>
        <div style={styles.heroBg} aria-hidden />
        <div style={styles.heroInner}>
          <p style={styles.eyebrow}>
            {ES ? 'REGISTRO BOTÁNICO · 3 DE MAYO' : 'BOTANICAL REGISTRY · 3 DE MAYO'}
          </p>
          <h1 style={styles.heroTitle}>
            {ES ? 'Las Especies del Mezcal' : 'The Species of Mezcal'}
          </h1>
          <p style={styles.heroSub}>
            {ES
              ? 'Cada agave que forma un mezcal artesanal: botánica, terroir, maridaje gastronómico y los palenques que los trabajan.'
              : 'Every agave behind artisanal mezcal: botany, terroir, gastronomy pairings, and the palenques that work them.'}
          </p>

          {/* Search */}
          <div style={styles.searchWrap}>
            <span style={styles.searchIcon} aria-hidden>⌕</span>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={ES ? 'Buscar por nombre, especie o sinónimo…' : 'Search by name, species or synonym…'}
              style={styles.searchInput}
              aria-label={ES ? 'Buscar agave' : 'Search agave'}
            />
            {search && (
              <button onClick={() => setSearch('')} style={styles.searchClear} aria-label="Clear search">
                ×
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════
          FILTER BAR
      ════════════════════════════════════ */}
      <div style={styles.filterBar}>
        <div style={styles.filterInner}>

          {/* Gastronomy buckets */}
          {buckets.length > 0 && (
            <div style={styles.filterGroup}>
              <span style={styles.filterLabel}>
                {ES ? 'Maridaje:' : 'Pairing:'}
              </span>
              <div style={styles.chipScroll}>
                <button
                  onClick={() => setActiveCategory(null)}
                  style={{
                    ...styles.filterChip,
                    ...(activeCategory === null ? styles.filterChipActive : {})
                  }}
                >
                  {ES ? 'Todos' : 'All'}
                </button>
                {buckets.map(b => (
                  <button
                    key={b.bucket_id}
                    onClick={() => setActiveCategory(activeCategory === b.bucket_id ? null : b.bucket_id)}
                    style={{
                      ...styles.filterChip,
                      ...(activeCategory === b.bucket_id ? styles.filterChipActive : {})
                    }}
                  >
                    {ES ? b.bucket_label_es : b.bucket_label_en}
                    <span style={styles.filterCount}>{b.species_count}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Group filter */}
          {groups.length > 0 && (
            <div style={styles.filterGroup}>
              <span style={styles.filterLabel}>
                {ES ? 'Complejo:' : 'Complex:'}
              </span>
              <div style={styles.chipScroll}>
                <button
                  onClick={() => setActiveGroup(null)}
                  style={{
                    ...styles.filterChip,
                    ...(activeGroup === null ? styles.filterChipActive : {})
                  }}
                >
                  {ES ? 'Todos' : 'All'}
                </button>
                {groups.map(g => (
                  <button
                    key={g}
                    onClick={() => setActiveGroup(activeGroup === g ? null : g)}
                    style={{
                      ...styles.filterChip,
                      ...(activeGroup === g ? styles.filterChipActive : {})
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Silvestre toggle */}
          <div style={styles.filterGroup}>
            <button
              onClick={() => setSilvestreOnly(!silvestreOnly)}
              style={{
                ...styles.silvestreToggle,
                ...(silvestreOnly ? styles.silvestreToggleActive : {})
              }}
            >
              <span style={{ fontSize: '14px' }}>🌵</span>
              {ES ? 'Solo Silvestre' : 'Wild Only'}
            </button>
          </div>

          {/* Clear */}
          {hasActiveFilters && (
            <button onClick={clearFilters} style={styles.clearBtn}>
              {ES ? 'Limpiar filtros' : 'Clear filters'}
            </button>
          )}
        </div>

        {/* Result count */}
        <div style={styles.resultCount}>
          {loading ? (
            <span style={{ color: 'var(--color-text-dim)' }}>…</span>
          ) : (
            <span>
              <strong style={{ color: 'var(--color-gold)' }}>{total}</strong>
              {' '}
              <span style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
                {ES ? 'especies' : 'species'}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════
          CONTENT
      ════════════════════════════════════ */}
      <div style={styles.content}>

        {loading && (
          <div style={styles.loadingRow}>
            <div style={styles.spinner} />
          </div>
        )}

        {!loading && agaves.length === 0 && (
          <div style={styles.emptyState}>
            <p style={{ fontSize: '2rem', marginBottom: '12px' }}>🌵</p>
            <p style={{ color: 'var(--color-text-muted)', fontFamily: 'Inter, sans-serif' }}>
              {ES ? 'No se encontraron especies con estos filtros.' : 'No species found with these filters.'}
            </p>
            <button onClick={clearFilters} style={styles.clearBtn}>
              {ES ? 'Limpiar filtros' : 'Clear filters'}
            </button>
          </div>
        )}

        {!loading && agaves.length > 0 && (
          <>
            {/* When no group filter is active, show grouped by taxonomic_complex */}
            {!activeGroup && !debouncedSearch ? (
              sortedKeys.map(key => (
                <section key={key} style={styles.complexSection}>
                  <div style={styles.complexHeader}>
                    <h2 style={styles.complexTitle}>{key}</h2>
                    <span style={styles.complexCount}>{grouped[key].length}</span>
                  </div>
                  <div style={styles.cardGrid}>
                    {grouped[key]
                      .sort((a, b) => (RECORD_TYPE_ORDER[a.record_type] ?? 0) - (RECORD_TYPE_ORDER[b.record_type] ?? 0))
                      .map(agave => (
                        <AgaveCard key={agave.slug} agave={agave} lang={lang} />
                      ))}
                  </div>
                </section>
              ))
            ) : (
              /* Flat grid when searching or filtering by group */
              <div style={{ ...styles.cardGrid, maxWidth: '1200px', margin: '0 auto', padding: '32px 48px' }}>
                {agaves.map(agave => (
                  <AgaveCard key={agave.slug} agave={agave} lang={lang} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ════════════════════════════════════
          BOTTOM CTA
      ════════════════════════════════════ */}
      <section style={styles.ctaBand}>
        <div style={styles.ctaInner}>
          <p style={styles.eyebrow}>
            {ES ? 'DATOS ABIERTOS' : 'OPEN DATA'}
          </p>
          <h2 style={styles.ctaTitle}>
            {ES ? '¿Usas este registro en tu palenque?' : 'Using this registry at your palenque?'}
          </h2>
          <p style={styles.ctaSub}>
            {ES
              ? 'Registra tus especies, tu nombre de maestro/a y tus marcas. Sin comisiones. Sin intermediarios.'
              : 'Register your species, your maestro/a name, and your brands. No commissions. No middlemen.'}
          </p>
          <Link href="/register" style={styles.btnPrimary}>
            {ES ? 'Registrar Palenque' : 'Register Palenque'}
          </Link>
        </div>
      </section>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .agave-card-grid { grid-template-columns: 1fr !important; }
          .body-grid { grid-template-columns: 1fr !important; }
        }
      ` }} />
    </main>
  )
}

// ─────────────────────────────────────────────────────────────
// AGAVE CARD
// ─────────────────────────────────────────────────────────────

function AgaveCard({ agave: a, lang }: { agave: AgaveSummary; lang: string }) {
  const ES = lang === 'es'
  const description = ES ? a.description_es : a.description_en

  const isSotol = a.botanical_genus === 'Dasylirion'
  const isEnsamble = a.record_type === 'Ensamble Blend'
  const isSilvestre = a.cultivation_status?.includes('Wild')

  const harvestRange = a.harvest_age_min
    ? (a.harvest_age_min === a.harvest_age_max
        ? `${a.harvest_age_min} yrs`
        : `${a.harvest_age_min}–${a.harvest_age_max ?? '?'} yrs`)
    : null

  return (
    <Link href={`/agaves/${a.slug}`} style={styles.card}>

      {/* Type badges */}
      <div style={styles.cardBadgeRow}>
        {isSotol && <span style={styles.badgeSotol}>SOTOL</span>}
        {isEnsamble && <span style={styles.badgeEnsamble}>ENSAMBLE</span>}
        {isSilvestre && <span style={styles.badgeSilvestre}>{ES ? 'SILVESTRE' : 'WILD'}</span>}
        {a.iucn_conservation_status?.toLowerCase().includes('threat') && (
          <span style={styles.badgeConservation}>EN RIESGO</span>
        )}
      </div>

      {/* Title */}
      <h3 style={styles.cardName}>{a.variant_name}</h3>
      {a.scientific_name && (
        <p style={styles.cardScientific}>{a.scientific_name}</p>
      )}

      {/* Description excerpt */}
      {description && (
        <p style={styles.cardDesc}>
          {description.length > 120 ? `${description.slice(0, 120)}…` : description}
        </p>
      )}

      {/* Flavor chips */}
      {a.flavor_tags && a.flavor_tags.length > 0 && (
        <div style={{ ...styles.chipRow, marginBottom: '10px' }}>
          {a.flavor_tags.slice(0, 4).map(t => (
            <span key={t} style={styles.flavorChip}>{t}</span>
          ))}
        </div>
      )}

      {/* Meta footer */}
      <div style={styles.cardFooter}>
        {harvestRange && (
          <span style={styles.footerPill}>⏳ {harvestRange}</span>
        )}
        {a.primary_states && a.primary_states.length > 0 && (
          <span style={styles.footerPill}>
            📍 {a.primary_states.slice(0, 2).join(', ')}
          </span>
        )}
        {a.market_share_pct != null && a.market_share_pct > 0 && (
          <span style={styles.footerPill}>📊 {a.market_share_pct}%</span>
        )}
        {a.governing_nom && (
          <span style={{ ...styles.footerPill, fontFamily: 'ui-monospace, monospace', fontSize: '10px' }}>
            {a.governing_nom}
          </span>
        )}
      </div>
    </Link>
  )
}

// ─────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  // HERO
  hero: {
    position: 'relative',
    padding: '100px 48px 60px',
    overflow: 'hidden',
  },
  heroBg: {
    position: 'absolute',
    inset: 0,
    background: 'radial-gradient(ellipse at 50% 0%, rgba(194,148,24,.07) 0%, transparent 60%)',
    pointerEvents: 'none',
  },
  heroInner: {
    position: 'relative',
    maxWidth: '800px',
    margin: '0 auto',
    textAlign: 'center',
  },
  eyebrow: {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '.1em',
    textTransform: 'uppercase',
    color: 'var(--color-gold)',
    fontFamily: 'Inter, sans-serif',
    margin: '0 0 12px',
  },
  heroTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 800,
    fontSize: 'clamp(2rem, 5vw, 3.5rem)',
    color: 'var(--color-text-primary)',
    lineHeight: 1.1,
    margin: '0 0 16px',
  },
  heroSub: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '1rem',
    lineHeight: 1.65,
    color: 'var(--color-text-muted)',
    maxWidth: '600px',
    margin: '0 auto 32px',
  },

  // SEARCH
  searchWrap: {
    position: 'relative',
    maxWidth: '560px',
    margin: '0 auto',
  },
  searchIcon: {
    position: 'absolute',
    left: '16px',
    top: '50%',
    transform: 'translateY(-50%)',
    fontSize: '18px',
    color: 'var(--color-text-dim)',
    pointerEvents: 'none',
  },
  searchInput: {
    width: '100%',
    padding: '14px 44px 14px 44px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    color: 'var(--color-text-primary)',
    fontSize: '15px',
    fontFamily: 'Inter, sans-serif',
    outline: 'none',
    boxSizing: 'border-box',
  },
  searchClear: {
    position: 'absolute',
    right: '14px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: 'var(--color-text-dim)',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '0',
    lineHeight: 1,
  },

  // FILTER BAR
  filterBar: {
    position: 'sticky',
    top: 0,
    zIndex: 20,
    background: 'rgba(8,8,8,.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--color-border)',
    padding: '12px 48px',
  },
  filterInner: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center',
  },
  filterGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  filterLabel: {
    fontSize: '11px',
    fontFamily: 'Inter, sans-serif',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase',
    letterSpacing: '.07em',
    flexShrink: 0,
  },
  chipScroll: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
  },
  filterChip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '5px 12px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    color: 'var(--color-text-muted)',
    fontSize: '12px',
    fontFamily: 'Inter, sans-serif',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all .15s',
  },
  filterChipActive: {
    background: 'rgba(194,148,24,.15)',
    border: '1px solid var(--color-gold)',
    color: 'var(--color-gold)',
  },
  filterCount: {
    background: 'rgba(255,255,255,.08)',
    borderRadius: '10px',
    padding: '1px 5px',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
  },
  silvestreToggle: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 14px',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '20px',
    color: 'var(--color-text-muted)',
    fontSize: '12px',
    fontFamily: 'Inter, sans-serif',
    cursor: 'pointer',
    transition: 'all .15s',
  },
  silvestreToggleActive: {
    background: 'rgba(34,197,94,.12)',
    border: '1px solid rgba(34,197,94,.4)',
    color: '#4ade80',
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-text-dim)',
    fontSize: '12px',
    fontFamily: 'Inter, sans-serif',
    cursor: 'pointer',
    padding: '5px 8px',
    textDecoration: 'underline',
  },
  resultCount: {
    marginLeft: 'auto',
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
  },

  // CONTENT
  content: {
    maxWidth: '1200px',
    margin: '0 auto',
  },
  loadingRow: {
    display: 'flex',
    justifyContent: 'center',
    padding: '80px 0',
  },
  spinner: {
    width: '36px',
    height: '36px',
    border: '2px solid var(--color-border)',
    borderTopColor: 'var(--color-gold)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  emptyState: {
    textAlign: 'center',
    padding: '80px 48px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  },

  // COMPLEX SECTION
  complexSection: {
    padding: '0 48px 48px',
  },
  complexHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    paddingTop: '40px',
    paddingBottom: '20px',
    borderBottom: '1px solid var(--color-border)',
    marginBottom: '24px',
  },
  complexTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: '1.1rem',
    color: 'var(--color-gold)',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '.06em',
  },
  complexCount: {
    background: 'rgba(194,148,24,.12)',
    border: '1px solid rgba(194,148,24,.2)',
    color: 'var(--color-gold)',
    borderRadius: '10px',
    padding: '2px 8px',
    fontSize: '11px',
    fontFamily: 'ui-monospace, monospace',
  },

  // CARD GRID
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '16px',
  },

  // AGAVE CARD
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '18px 20px',
    textDecoration: 'none',
    color: 'inherit',
    transition: 'border-color .2s, transform .2s',
    cursor: 'pointer',
  },
  cardBadgeRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px',
    marginBottom: '10px',
    minHeight: '20px',
  },
  badgeSotol: {
    background: 'rgba(249,115,22,.1)',
    border: '1px solid rgba(249,115,22,.3)',
    color: '#fb923c',
    fontSize: '9px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '2px 7px',
    borderRadius: '3px',
  },
  badgeEnsamble: {
    background: 'rgba(139,92,246,.1)',
    border: '1px solid rgba(139,92,246,.3)',
    color: '#a78bfa',
    fontSize: '9px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '2px 7px',
    borderRadius: '3px',
  },
  badgeSilvestre: {
    background: 'rgba(34,197,94,.08)',
    border: '1px solid rgba(34,197,94,.25)',
    color: '#4ade80',
    fontSize: '9px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '2px 7px',
    borderRadius: '3px',
  },
  badgeConservation: {
    background: 'rgba(239,68,68,.08)',
    border: '1px solid rgba(239,68,68,.25)',
    color: '#f87171',
    fontSize: '9px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '2px 7px',
    borderRadius: '3px',
  },
  cardName: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: '1rem',
    color: 'var(--color-text-primary)',
    margin: '0 0 3px',
    lineHeight: 1.3,
  },
  cardScientific: {
    fontFamily: 'Inter, sans-serif',
    fontStyle: 'italic',
    fontSize: '12px',
    color: 'var(--color-text-dim)',
    margin: '0 0 10px',
  },
  cardDesc: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '12px',
    lineHeight: 1.6,
    color: 'var(--color-text-muted)',
    margin: '0 0 12px',
    flexGrow: 1,
  },
  chipRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px',
  },
  flavorChip: {
    background: 'rgba(255,255,255,.04)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-dim)',
    fontSize: '10px',
    padding: '2px 7px',
    borderRadius: '20px',
    fontFamily: 'Inter, sans-serif',
  },
  cardFooter: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px',
    marginTop: '10px',
    paddingTop: '10px',
    borderTop: '1px solid var(--color-border-subtle)',
  },
  footerPill: {
    fontSize: '11px',
    color: 'var(--color-text-dim)',
    fontFamily: 'Inter, sans-serif',
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    padding: '2px 7px',
    borderRadius: '4px',
    whiteSpace: 'nowrap',
  },

  // CTA BAND
  ctaBand: {
    background: 'var(--color-surface)',
    borderTop: '1px solid var(--color-border)',
    padding: '80px 48px',
    textAlign: 'center',
    marginTop: '48px',
  },
  ctaInner: {
    maxWidth: '560px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    alignItems: 'center',
  },
  ctaTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: 'clamp(1.4rem, 3vw, 2rem)',
    color: 'var(--color-text-primary)',
    margin: 0,
  },
  ctaSub: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    color: 'var(--color-text-muted)',
    margin: 0,
    lineHeight: 1.6,
  },
  btnPrimary: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '12px 28px',
    background: 'var(--color-gold)',
    color: '#000',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    marginTop: '8px',
  },
}
