'use client'
// app/agaves/[slug]/page.tsx
// 3demayo.com · Agave Detail Page
// Design system: dark heritage registry — #080808 bg, gold #c29418 accents
// Bilingual: useLang() t(es, en) hook from app/context/LangContext

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useLang } from '../../components/LangContext'

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface AgaveDetail {
  slug: string
  record_type: string
  botanical_genus: string
  scientific_name: string
  taxonomic_complex: string
  variant_name: string
  local_synonyms: string[] | null
  taxonomic_notes: string | null
  taxonomic_clarification: string | null
  reproductive_biology: string | null
  iucn_conservation_status: string | null
  height_range_m: string | null
  leaf_morphology: string | null
  pina_form: string | null
  primary_states: string[] | null
  primary_municipalities: string[] | null
  governing_nom: string | null
  nom_categories: string[] | null
  cultivation_status: string | null
  harvest_age_min: number | null
  harvest_age_max: number | null
  flavor_tags: string[] | null
  flavor_profile: string | null
  gastronomy_pairing_tags: string[] | null
  gastronomy_dish_examples: string | null
  gastronomy_category: string | null
  distillation_passes: number | null
  saponin_risk: string | null
  applicable_denominations: string[] | null
  dom_states: string[] | null
  market_share_pct: number | null
  agave_kg_per_liter_min: number | null
  agave_kg_per_liter_max: number | null
  description_es: string | null
  description_en: string | null
  ensamble_components: EnsambleComponent[] | null
}

interface EnsambleComponent {
  component_slug: string
  common_name: string | null
  typical_ratio_pct: number | null
  role: string
  note: string | null
}

interface Facility {
  slug: string
  name: string
  state: string
  municipality: string
  altitude_m: number | null
  maestro_name: string | null
  is_maestra: boolean
  production_method: string | null
  distillation_type: string | null
  certifications: string[] | null
  nom_number: string | null
  dom_included: boolean
  dom_eligible_municipality: boolean | null
  website: string | null
  instagram: string | null
  brands: string[] | null
  description_es: string | null
  description_en: string | null
}

interface SiblingAgave {
  slug: string
  variant_name: string
  scientific_name: string | null
  gastronomy_category: string | null
  record_type: string
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

const GASTRONOMY_LABELS: Record<string, { en: string; es: string }> = {
  'raw-bar-ceviche':     { en: 'Raw Bar & Citrus Ceviche',           es: 'Barra Cruda y Ceviche Cítrico' },
  'dark-mole-braise':    { en: 'Dark Moles, Cacao & Braised Meats',  es: 'Moles Oscuros y Carnes Braseadas' },
  'roasted-pork-earthy': { en: 'Roasted Pork, Squash & Earthy Stews',es: 'Cerdo Tatemado y Guisos Terrosos' },
  'grilled-smoked':      { en: 'Grilled & Smoked Meats',             es: 'Carnes a las Brasas y Ahumadas' },
  'regional-highland':   { en: 'Regional Highland Classics',         es: 'Clásicos del Altiplano Central' },
  'cheese-dessert':      { en: 'Artisanal Cheese & Desserts',        es: 'Quesos Artesanales y Postres' },
}

const REPRO_LABELS: Record<string, { en: string; es: string }> = {
  'monocarpic_seed':    { en: 'Monocarpic — seed only', es: 'Monocárpico — solo semilla' },
  'monocarpic_hijuelo': { en: 'Monocarpic — hijuelo clones', es: 'Monocárpico — hijuelos' },
  'monocarpic_mixed':   { en: 'Monocarpic — seed & hijuelo', es: 'Monocárpico — semilla e hijuelo' },
  'polycarpic_regrowth':{ en: 'Polycarpic — regrows after harvest', es: 'Policárpico — rebrota tras cosecha' },
}

function HarvestRange(a: AgaveDetail) {
  if (!a.harvest_age_min && !a.harvest_age_max) return null
  if (a.harvest_age_min === a.harvest_age_max) return `${a.harvest_age_min} yrs`
  return `${a.harvest_age_min ?? '?'}–${a.harvest_age_max ?? '?'} yrs`
}

// ─────────────────────────────────────────────────────────────
// MAIN PAGE COMPONENT
// ─────────────────────────────────────────────────────────────

export default function AgaveDetailPage() {
  const params = useParams<{ slug: string }>()
  const { lang } = useLang()
  const ES = lang === 'es'

  const [agave, setAgave] = useState<AgaveDetail | null>(null)
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [siblings, setSiblings] = useState<SiblingAgave[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [descLang, setDescLang] = useState<'es' | 'en'>('es')

  useEffect(() => {
    fetch(`/api/agaves/${params.slug}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(data => {
        setAgave(data.agave)
        setFacilities(data.facilities ?? [])
        setSiblings(data.siblings ?? [])
        setLoading(false)
      })
      .catch(() => {
        setError('Not found')
        setLoading(false)
      })
  }, [params.slug])

  if (loading) return <LoadingState />
  if (error || !agave) return <NotFoundState />

  const description = descLang === 'es'
    ? agave.description_es
    : agave.description_en

  const gastroCat = agave.gastronomy_category
    ? GASTRONOMY_LABELS[agave.gastronomy_category]
    : null

  const isSotol = agave.botanical_genus === 'Dasylirion'
  const isEnsamble = agave.record_type === 'Ensamble Blend'

  return (
    <>
      {/* ── SEO meta (client-side, server metadata handled in generateMetadata) */}
      <title>{`${agave.variant_name} — 3 de Mayo Registry`}</title>

      <main style={{ background: 'var(--color-black)', minHeight: '100vh', color: 'var(--color-text-primary)' }}>

        {/* ════════════════════════════════════
            HERO BAND
        ════════════════════════════════════ */}
        <section style={styles.hero}>
          <div style={styles.heroBg} aria-hidden />
          <div style={styles.heroInner}>

            {/* Breadcrumb */}
            <nav style={styles.breadcrumb} aria-label="breadcrumb">
              <Link href="/agaves" style={styles.breadcrumbLink}>
                {ES ? '← Todos los Agaves' : '← All Agaves'}
              </Link>
              {agave.taxonomic_complex && (
                <>
                  <span style={{ color: 'var(--color-text-dim)', margin: '0 8px' }}>·</span>
                  <span style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
                    {agave.taxonomic_complex}
                  </span>
                </>
              )}
            </nav>

            {/* Badge row */}
            <div style={styles.badgeRow}>
              {isSotol && (
                <span style={styles.badgeSotol}>
                  {ES ? 'NO ES AGAVE · SOTOL' : 'NOT AGAVE · SOTOL'}
                </span>
              )}
              {isEnsamble && (
                <span style={styles.badgeEnsamble}>
                  {ES ? 'ENSAMBLE BLEND' : 'ENSAMBLE BLEND'}
                </span>
              )}
              {agave.cultivation_status?.includes('Wild') && (
                <span style={styles.badgeSilvestre}>
                  {ES ? 'SILVESTRE' : 'WILD'}
                </span>
              )}
              {agave.iucn_conservation_status && (
                <span style={styles.badgeConservation}>
                  {agave.iucn_conservation_status.toUpperCase()}
                </span>
              )}
            </div>

            {/* Headline */}
            <h1 style={styles.heroTitle}>{agave.variant_name}</h1>
            {agave.scientific_name && (
              <p style={styles.heroScientific}>{agave.scientific_name}</p>
            )}

            {/* Local synonyms */}
            {agave.local_synonyms && agave.local_synonyms.length > 0 && (
              <p style={styles.heroSynonyms}>
                <span style={{ color: 'var(--color-text-dim)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.08em' }}>
                  {ES ? 'También conocido como: ' : 'Also known as: '}
                </span>
                {agave.local_synonyms.join(' · ')}
              </p>
            )}

            {/* Key stats strip */}
            <div style={styles.statsStrip}>
              {HarvestRange(agave) && (
                <StatPill
                  label={ES ? 'Madurez' : 'Maturity'}
                  value={HarvestRange(agave)!}
                  icon="⏳"
                />
              )}
              {agave.primary_states && agave.primary_states.length > 0 && (
                <StatPill
                  label={ES ? 'Estados' : 'States'}
                  value={agave.primary_states.slice(0, 3).join(', ')}
                  icon="📍"
                />
              )}
              {agave.market_share_pct != null && (
                <StatPill
                  label={ES ? 'Prod. nacional' : 'Nat\'l production'}
                  value={`${agave.market_share_pct}%`}
                  icon="📊"
                />
              )}
              {agave.distillation_passes != null && agave.distillation_passes > 1 && (
                <StatPill
                  label={ES ? 'Destilaciones' : 'Distillations'}
                  value={`${agave.distillation_passes}×`}
                  icon="🔥"
                />
              )}
              {agave.agave_kg_per_liter_min != null && (
                <StatPill
                  label={ES ? 'Kg agave/litro' : 'Kg agave/liter'}
                  value={`${agave.agave_kg_per_liter_min}–${agave.agave_kg_per_liter_max}`}
                  icon="⚖️"
                />
              )}
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════
            BODY — 2-col layout
        ════════════════════════════════════ */}
        <div style={styles.bodyGrid}>

          {/* ── LEFT COLUMN ── */}
          <div style={styles.leftCol}>

            {/* Taxonomic alert */}
            {agave.taxonomic_clarification && (
              <AlertBox>
                <strong>⚠ {ES ? 'Nota taxonómica:' : 'Taxonomic note:'}</strong>{' '}
                {agave.taxonomic_clarification}
              </AlertBox>
            )}

            {/* Description */}
            <section style={styles.card}>
              <div style={styles.cardHeader}>
                <h2 style={styles.cardTitle}>
                  {ES ? 'Descripción' : 'Description'}
                </h2>
                <LangToggle current={descLang} onChange={setDescLang} />
              </div>
              {description ? (
                <p style={styles.bodyText}>{description}</p>
              ) : (
                <p style={styles.mutedText}>
                  {ES ? 'Descripción no disponible.' : 'Description not available.'}
                </p>
              )}
              {agave.taxonomic_notes && (
                <p style={{ ...styles.bodyText, marginTop: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
                  {agave.taxonomic_notes}
                </p>
              )}
            </section>

            {/* Ensamble composition */}
            {isEnsamble && agave.ensamble_components && agave.ensamble_components.length > 0 && (
              <section style={styles.card}>
                <h2 style={styles.cardTitle}>
                  {ES ? 'Composición del Ensamble' : 'Ensamble Composition'}
                </h2>
                <p style={{ ...styles.mutedText, marginBottom: '16px' }}>
                  {ES
                    ? 'Co-horneado y co-fermentado en un solo lote. No es una mezcla de destilados terminados.'
                    : 'Co-roasted and co-fermented in a single batch. Not a blend of finished distillates.'}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {agave.ensamble_components.map(c => (
                    <div key={c.component_slug} style={styles.ensambleRow}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Link href={`/agaves/${c.component_slug}`} style={styles.ensambleSlugLink}>
                          {c.common_name ?? c.component_slug}
                        </Link>
                        <span style={styles.rolePill}>{c.role.replace('_', ' ')}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {c.typical_ratio_pct != null && (
                          <span style={styles.ratioPill}>{c.typical_ratio_pct}%</span>
                        )}
                      </div>
                      {c.note && (
                        <p style={{ ...styles.mutedText, marginTop: '4px', fontSize: '12px', gridColumn: '1 / -1' }}>
                          {c.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Gastronomy pairings */}
            {(agave.gastronomy_pairing_tags || agave.gastronomy_dish_examples) && (
              <section style={styles.card}>
                <h2 style={styles.cardTitle}>
                  {ES ? 'Maridaje Gastronómico' : 'Gastronomy Pairings'}
                </h2>
                {gastroCat && (
                  <div style={styles.gastroBucket}>
                    <span style={styles.gastroBucketLabel}>
                      {ES ? gastroCat.es : gastroCat.en}
                    </span>
                  </div>
                )}
                {agave.flavor_tags && agave.flavor_tags.length > 0 && (
                  <div style={{ marginBottom: '14px' }}>
                    <p style={{ ...styles.mutedText, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '8px' }}>
                      {ES ? 'Perfil de sabor' : 'Flavor profile'}
                    </p>
                    <div style={styles.chipRow}>
                      {agave.flavor_tags.map(tag => (
                        <span key={tag} style={styles.flavorChip}>{tag}</span>
                      ))}
                    </div>
                  </div>
                )}
                {agave.gastronomy_pairing_tags && agave.gastronomy_pairing_tags.length > 0 && (
                  <div style={{ marginBottom: '14px' }}>
                    <p style={{ ...styles.mutedText, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '8px' }}>
                      {ES ? 'Marida con' : 'Pairs with'}
                    </p>
                    <div style={styles.chipRow}>
                      {agave.gastronomy_pairing_tags.map(tag => (
                        <span key={tag} style={styles.pairingChip}>{tag}</span>
                      ))}
                    </div>
                  </div>
                )}
                {agave.gastronomy_dish_examples && (
                  <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '12px', marginTop: '8px' }}>
                    <p style={{ ...styles.mutedText, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '6px' }}>
                      {ES ? 'Ejemplos de platillos' : 'Dish examples'}
                    </p>
                    <p style={{ ...styles.bodyText, fontStyle: 'italic' }}>
                      {agave.gastronomy_dish_examples}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Triple distillation note */}
            {agave.saponin_risk === 'high' && (
              <AlertBox variant="info">
                <strong>🔬 {ES ? 'Destilación triple — necesidad técnica:' : 'Triple distillation — technical necessity:'}</strong>{' '}
                {ES
                  ? 'Las saponinas esteroidales de este agave producen espuma violenta durante la destilación. La destilación múltiple es un requisito técnico, no una declaración de prestigio.'
                  : 'The steroidal saponins in this agave cause violent foaming during distillation. Multiple passes are a technical necessity, not a prestige claim.'}
              </AlertBox>
            )}

          </div>

          {/* ── RIGHT COLUMN ── */}
          <aside style={styles.rightCol}>

            {/* Botanical data card */}
            <section style={styles.card}>
              <h2 style={styles.cardTitle}>
                {ES ? 'Datos Botánicos' : 'Botanical Data'}
              </h2>
              <DataRow label={ES ? 'Género' : 'Genus'} value={agave.botanical_genus} />
              <DataRow label={ES ? 'Nombre científico' : 'Scientific name'} value={agave.scientific_name} mono />
              <DataRow label={ES ? 'Complejo taxonómico' : 'Taxonomic complex'} value={agave.taxonomic_complex} />
              <DataRow label={ES ? 'Biología reproductiva' : 'Reproductive biology'}
                value={agave.reproductive_biology
                  ? (REPRO_LABELS[agave.reproductive_biology]
                      ? (ES
                          ? REPRO_LABELS[agave.reproductive_biology].es
                          : REPRO_LABELS[agave.reproductive_biology].en)
                      : agave.reproductive_biology)
                  : null}
              />
              <DataRow label={ES ? 'Altura' : 'Height'} value={agave.height_range_m ? `${agave.height_range_m} m` : null} />
              <DataRow label={ES ? 'Morfología de pencas' : 'Leaf morphology'} value={agave.leaf_morphology} />
              <DataRow label={ES ? 'Forma de piña/corazón' : 'Heart / piña form'} value={agave.pina_form} />
              <DataRow label={ES ? 'Estado de conservación' : 'Conservation status'}
                value={agave.iucn_conservation_status}
                highlight={
                  agave.iucn_conservation_status?.toLowerCase().includes('threat') ||
                  agave.iucn_conservation_status?.toLowerCase().includes('endangered')
                }
              />
            </section>

            {/* Regulatory / NOM card */}
            <section style={styles.card}>
              <h2 style={styles.cardTitle}>
                {ES ? 'Marco Regulatorio' : 'Regulatory Framework'}
              </h2>
              <DataRow label="NOM" value={agave.governing_nom} mono />
              {agave.applicable_denominations && agave.applicable_denominations.length > 0 && (
                <div style={styles.dataRow}>
                  <span style={styles.dataLabel}>{ES ? 'Denominaciones' : 'Denominations'}</span>
                  <div style={styles.chipRow}>
                    {agave.applicable_denominations.map(d => (
                      <span key={d} style={styles.nomChip}>{d.replace('_', ' ')}</span>
                    ))}
                  </div>
                </div>
              )}
              {agave.nom_categories && agave.nom_categories.length > 0 && (
                <div style={styles.dataRow}>
                  <span style={styles.dataLabel}>{ES ? 'Categorías NOM' : 'NOM categories'}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {agave.nom_categories.map(c => (
                      <span key={c} style={{ ...styles.nomChip, background: 'rgba(194,148,24,.08)' }}>{c}</span>
                    ))}
                  </div>
                </div>
              )}
              <DataRow label={ES ? 'Cultivo' : 'Cultivation'} value={agave.cultivation_status} />
              <DataRow label={ES ? 'Madurez para cosecha' : 'Harvest maturity'} value={HarvestRange(agave)} />
            </section>

            {/* Geographic distribution */}
            {agave.primary_states && agave.primary_states.length > 0 && (
              <section style={styles.card}>
                <h2 style={styles.cardTitle}>
                  {ES ? 'Distribución Geográfica' : 'Geographic Distribution'}
                </h2>
                <div style={styles.chipRow}>
                  {agave.primary_states.map(s => (
                    <span key={s} style={styles.stateChip}>{s}</span>
                  ))}
                </div>
                {agave.primary_municipalities && agave.primary_municipalities.length > 0 && (
                  <div style={{ marginTop: '12px' }}>
                    <p style={{ ...styles.mutedText, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '6px' }}>
                      {ES ? 'Municipios principales' : 'Key municipalities'}
                    </p>
                    <p style={{ ...styles.bodyText, fontSize: '13px' }}>
                      {agave.primary_municipalities.join(' · ')}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Sibling species */}
            {siblings.length > 0 && (
              <section style={styles.card}>
                <h2 style={styles.cardTitle}>
                  {ES ? 'Especies del mismo complejo' : 'Same Taxonomic Complex'}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {siblings.map(s => (
                    <Link key={s.slug} href={`/agaves/${s.slug}`} style={styles.siblingLink}>
                      <span>{s.variant_name}</span>
                      {s.scientific_name && (
                        <span style={{ color: 'var(--color-text-dim)', fontSize: '11px', fontStyle: 'italic' }}>
                          {s.scientific_name}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              </section>
            )}

          </aside>
        </div>

        {/* ════════════════════════════════════
            FACILITIES SECTION — full width
        ════════════════════════════════════ */}
        <section style={styles.facilitiesSection}>
          <div style={styles.sectionInner}>
            <div style={styles.sectionHead}>
              <p style={styles.eyebrow}>
                {ES ? 'PRODUCTORES CERTIFICADOS' : 'CERTIFIED PRODUCERS'}
              </p>
              <h2 style={styles.sectionTitle}>
                {ES
                  ? `Palenques que trabajan ${agave.variant_name}`
                  : `Palenques Working ${agave.variant_name}`}
              </h2>
              <p style={styles.sectionSub}>
                {facilities.length > 0
                  ? (ES
                      ? `${facilities.length} instalaciones registradas con esta especie.`
                      : `${facilities.length} registered facilities working this species.`)
                  : (ES
                      ? 'No hay instalaciones registradas aún para esta especie.'
                      : 'No registered facilities yet for this species.')
                }
              </p>
            </div>

            {facilities.length > 0 && (
              <div style={styles.facilityGrid}>
                {facilities.map(f => (
                  <FacilityCard key={f.slug} facility={f} lang={lang} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ════════════════════════════════════
            BOTTOM CTA BAND
        ════════════════════════════════════ */}
        <section style={styles.ctaBand}>
          <div style={styles.ctaInner}>
            <p style={styles.eyebrow}>
              {ES ? 'REGISTRO ABIERTO' : 'OPEN REGISTRY'}
            </p>
            <h2 style={styles.ctaTitle}>
              {ES ? '¿Produces mezcal con esta especie?' : 'Do you produce mezcal with this species?'}
            </h2>
            <p style={styles.ctaSub}>
              {ES
                ? 'Registra tu palenque. Gratuito. Sin comisiones. Para siempre.'
                : 'Register your palenque. Free. No commissions. Forever.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/register" style={styles.btnPrimary}>
                {ES ? 'Registrar Palenque' : 'Register Palenque'}
              </Link>
              <Link href="/agaves" style={styles.btnGhost}>
                {ES ? 'Explorar todos los agaves' : 'Explore all agaves'}
              </Link>
            </div>
          </div>
        </section>

      </main>
    </>
  )
}

// ─────────────────────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────────────────────

function LoadingState() {
  return (
    <div style={{ background: 'var(--color-black)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: '48px', height: '48px', border: '2px solid var(--color-border)', borderTopColor: 'var(--color-gold)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'Inter, sans-serif' }}>Cargando…</p>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { to { transform: rotate(360deg); } }` }} />
    </div>
  )
}

function NotFoundState() {
  return (
    <div style={{ background: 'var(--color-black)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
      <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>Especie no encontrada</p>
      <Link href="/agaves" style={{ color: 'var(--color-gold)', textDecoration: 'none', fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>
        ← Volver al registro
      </Link>
    </div>
  )
}

function StatPill({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div style={styles.statPill}>
      <span style={{ fontSize: '16px' }}>{icon}</span>
      <div>
        <p style={{ color: 'var(--color-text-dim)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '.07em', margin: '0 0 2px' }}>{label}</p>
        <p style={{ color: 'var(--color-text-primary)', fontSize: '14px', fontWeight: 600, margin: 0, fontFamily: 'Inter, sans-serif' }}>{value}</p>
      </div>
    </div>
  )
}

function DataRow({
  label,
  value,
  mono = false,
  highlight = false
}: {
  label: string
  value: string | null | undefined
  mono?: boolean
  highlight?: boolean
}) {
  if (!value) return null
  return (
    <div style={styles.dataRow}>
      <span style={styles.dataLabel}>{label}</span>
      <span style={{
        ...styles.dataValue,
        fontFamily: mono ? 'ui-monospace, monospace' : 'inherit',
        color: highlight ? '#ef4444' : 'var(--color-text-primary)'
      }}>
        {value}
      </span>
    </div>
  )
}

function LangToggle({
  current,
  onChange
}: {
  current: 'es' | 'en'
  onChange: (l: 'es' | 'en') => void
}) {
  return (
    <div style={styles.langToggle}>
      {(['es', 'en'] as const).map(l => (
        <button
          key={l}
          onClick={() => onChange(l)}
          style={{
            ...styles.langBtn,
            background: current === l ? 'var(--color-gold)' : 'transparent',
            color: current === l ? '#000' : 'var(--color-text-muted)',
          }}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

function AlertBox({ children, variant = 'warning' }: { children: React.ReactNode; variant?: 'warning' | 'info' }) {
  const bg = variant === 'warning' ? 'rgba(239,68,68,.08)' : 'rgba(29,111,222,.1)'
  const border = variant === 'warning' ? 'rgba(239,68,68,.3)' : 'rgba(29,111,222,.3)'
  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: '8px', padding: '14px 16px', marginBottom: '16px', fontSize: '13px', lineHeight: 1.6, color: 'var(--color-text-secondary)', fontFamily: 'Inter, sans-serif' }}>
      {children}
    </div>
  )
}

function FacilityCard({ facility: f, lang }: { facility: Facility; lang: string }) {
  const ES = lang === 'es'
  const desc = ES ? f.description_es : f.description_en

  return (
    <article style={styles.facilityCard}>
      {/* Maestra badge */}
      {f.is_maestra && (
        <div style={styles.maestraBadge}>✦ MAESTRA MEZCALERA</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
        <div>
          <h3 style={styles.facilityName}>{f.name}</h3>
          <p style={styles.facilityMeta}>
            {f.municipality} · {f.state}
            {f.altitude_m != null && ` · ${f.altitude_m}m`}
          </p>
        </div>
        {f.dom_included && (
          <span style={styles.domBadge}>DOM ✓</span>
        )}
      </div>

      {f.maestro_name && (
        <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', margin: '0 0 8px', fontFamily: 'Inter, sans-serif' }}>
          {ES ? 'Maestro/a: ' : 'Maestro/a: '}<strong style={{ color: 'var(--color-text-secondary)' }}>{f.maestro_name}</strong>
        </p>
      )}

      {/* Production chips */}
      <div style={{ ...styles.chipRow, marginBottom: '10px' }}>
        {f.production_method && <span style={styles.methodChip}>{f.production_method}</span>}
        {f.distillation_type && <span style={styles.methodChip}>{f.distillation_type}</span>}
        {f.certifications?.map(c => (
          <span key={c} style={styles.certChip}>{c}</span>
        ))}
      </div>

      {/* NOM */}
      {f.nom_number && (
        <p style={{ color: 'var(--color-text-dim)', fontSize: '12px', fontFamily: 'ui-monospace, monospace', margin: '0 0 8px' }}>
          NOM {f.nom_number}
        </p>
      )}

      {/* Brands */}
      {f.brands && f.brands.length > 0 && (
        <p style={{ color: 'var(--color-text-muted)', fontSize: '12px', margin: '0 0 10px', fontFamily: 'Inter, sans-serif' }}>
          <span style={{ color: 'var(--color-text-dim)', textTransform: 'uppercase', letterSpacing: '.06em', fontSize: '11px' }}>
            {ES ? 'Marcas: ' : 'Brands: '}
          </span>
          {f.brands.join(' · ')}
        </p>
      )}

      {/* Description */}
      {desc && (
        <p style={{ color: 'var(--color-text-muted)', fontSize: '13px', lineHeight: 1.6, margin: '0 0 12px', fontFamily: 'Inter, sans-serif', borderTop: '1px solid var(--color-border)', paddingTop: '10px' }}>
          {desc}
        </p>
      )}

      {/* Links */}
      <div style={{ display: 'flex', gap: '10px', marginTop: 'auto', flexWrap: 'wrap' }}>
        <Link href={`/palenques/${f.slug}`} style={styles.facilityLink}>
          {ES ? 'Ver palenque →' : 'View palenque →'}
        </Link>
        {f.website && (
          <a href={f.website} target="_blank" rel="noopener noreferrer" style={styles.facilityLinkSecondary}>
            {ES ? 'Sitio web' : 'Website'}
          </a>
        )}
        {f.instagram && (
          <a href={`https://instagram.com/${f.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" style={styles.facilityLinkSecondary}>
            Instagram
          </a>
        )}
      </div>
    </article>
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
    background: 'radial-gradient(ellipse at 50% 0%, rgba(194,148,24,.08) 0%, transparent 65%)',
    pointerEvents: 'none',
  },
  heroInner: {
    position: 'relative',
    maxWidth: '900px',
    margin: '0 auto',
  },
  breadcrumb: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '24px',
  },
  breadcrumbLink: {
    color: 'var(--color-gold)',
    textDecoration: 'none',
    fontSize: '13px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 500,
  },
  badgeRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginBottom: '16px',
  },
  badgeSotol: {
    background: 'rgba(249,115,22,.12)',
    border: '1px solid rgba(249,115,22,.35)',
    color: '#fb923c',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '4px 10px',
    borderRadius: '4px',
  },
  badgeEnsamble: {
    background: 'rgba(139,92,246,.12)',
    border: '1px solid rgba(139,92,246,.35)',
    color: '#a78bfa',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '4px 10px',
    borderRadius: '4px',
  },
  badgeSilvestre: {
    background: 'rgba(34,197,94,.1)',
    border: '1px solid rgba(34,197,94,.3)',
    color: '#4ade80',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '4px 10px',
    borderRadius: '4px',
  },
  badgeConservation: {
    background: 'rgba(239,68,68,.1)',
    border: '1px solid rgba(239,68,68,.3)',
    color: '#f87171',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.1em',
    padding: '4px 10px',
    borderRadius: '4px',
  },
  heroTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 800,
    fontSize: 'clamp(2.2rem, 5vw, 3.8rem)',
    color: 'var(--color-text-primary)',
    lineHeight: 1.1,
    margin: '0 0 10px',
  },
  heroScientific: {
    fontFamily: 'Inter, sans-serif',
    fontStyle: 'italic',
    fontSize: '1.1rem',
    color: 'var(--color-text-muted)',
    margin: '0 0 10px',
  },
  heroSynonyms: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    color: 'var(--color-text-muted)',
    margin: '0 0 28px',
  },
  statsStrip: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    marginTop: '8px',
  },
  statPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    padding: '10px 16px',
  },

  // BODY GRID
  bodyGrid: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '32px 48px 48px',
    display: 'grid',
    gridTemplateColumns: '1fr 360px',
    gap: '28px',
    alignItems: 'start',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },

  // CARD
  card: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '20px 24px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '14px',
  },
  cardTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: '1rem',
    color: 'var(--color-gold)',
    margin: 0,
    textTransform: 'uppercase',
    letterSpacing: '.06em',
  },
  bodyText: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    lineHeight: 1.72,
    color: 'var(--color-text-secondary)',
    margin: 0,
  },
  mutedText: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    lineHeight: 1.6,
    color: 'var(--color-text-muted)',
    margin: 0,
  },

  // DATA ROWS
  dataRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '8px 0',
    borderBottom: '1px solid var(--color-border-subtle)',
  },
  dataLabel: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '12px',
    color: 'var(--color-text-dim)',
    textTransform: 'uppercase',
    letterSpacing: '.06em',
    flexShrink: 0,
    paddingTop: '2px',
  },
  dataValue: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    color: 'var(--color-text-primary)',
    textAlign: 'right',
  },

  // CHIPS
  chipRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
  },
  flavorChip: {
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: '11px',
    padding: '3px 9px',
    borderRadius: '20px',
    fontFamily: 'Inter, sans-serif',
  },
  pairingChip: {
    background: 'rgba(194,148,24,.1)',
    border: '1px solid rgba(194,148,24,.25)',
    color: 'var(--color-gold)',
    fontSize: '11px',
    padding: '3px 9px',
    borderRadius: '20px',
    fontFamily: 'Inter, sans-serif',
  },
  nomChip: {
    background: 'rgba(29,111,222,.1)',
    border: '1px solid rgba(29,111,222,.25)',
    color: '#60a5fa',
    fontSize: '11px',
    padding: '3px 9px',
    borderRadius: '4px',
    fontFamily: 'ui-monospace, monospace',
    letterSpacing: '.04em',
  },
  stateChip: {
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-secondary)',
    fontSize: '12px',
    padding: '4px 10px',
    borderRadius: '6px',
    fontFamily: 'Inter, sans-serif',
  },
  methodChip: {
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: '11px',
    padding: '3px 9px',
    borderRadius: '4px',
    fontFamily: 'Inter, sans-serif',
  },
  certChip: {
    background: 'rgba(34,197,94,.08)',
    border: '1px solid rgba(34,197,94,.2)',
    color: '#4ade80',
    fontSize: '11px',
    padding: '3px 9px',
    borderRadius: '4px',
    fontFamily: 'Inter, sans-serif',
  },

  // GASTRONOMY
  gastroBucket: {
    marginBottom: '14px',
    padding: '8px 12px',
    background: 'rgba(194,148,24,.06)',
    borderLeft: '3px solid var(--color-gold)',
    borderRadius: '0 6px 6px 0',
  },
  gastroBucketLabel: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--color-gold)',
  },

  // ENSAMBLE
  ensambleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '8px 12px',
    background: 'var(--color-surface-raised)',
    borderRadius: '8px',
    gap: '8px',
    flexWrap: 'wrap',
  },
  ensambleSlugLink: {
    color: 'var(--color-text-primary)',
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    fontWeight: 600,
    textDecoration: 'none',
  },
  rolePill: {
    background: 'rgba(194,148,24,.12)',
    color: 'var(--color-gold-muted)',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    padding: '2px 7px',
    borderRadius: '3px',
    letterSpacing: '.04em',
  },
  ratioPill: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: '12px',
    fontFamily: 'ui-monospace, monospace',
    padding: '3px 8px',
    borderRadius: '4px',
  },

  // SIBLING LINKS
  siblingLink: {
    display: 'flex',
    flexDirection: 'column',
    padding: '8px 10px',
    background: 'var(--color-surface-raised)',
    borderRadius: '8px',
    textDecoration: 'none',
    color: 'var(--color-text-secondary)',
    fontSize: '13px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 500,
    transition: 'background .15s',
    gap: '2px',
  },

  // LANG TOGGLE
  langToggle: {
    display: 'flex',
    gap: '2px',
    background: 'var(--color-surface-raised)',
    borderRadius: '6px',
    padding: '2px',
  },
  langBtn: {
    padding: '4px 10px',
    borderRadius: '4px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '11px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    letterSpacing: '.07em',
    transition: 'all .15s',
  },

  // FACILITIES
  facilitiesSection: {
    background: 'var(--color-surface)',
    borderTop: '1px solid var(--color-border)',
    borderBottom: '1px solid var(--color-border)',
    padding: '64px 48px',
  },
  sectionInner: {
    maxWidth: '1200px',
    margin: '0 auto',
  },
  sectionHead: {
    textAlign: 'center',
    maxWidth: '640px',
    margin: '0 auto 40px',
  },
  eyebrow: {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '.1em',
    textTransform: 'uppercase',
    color: 'var(--color-gold)',
    fontFamily: 'Inter, sans-serif',
    margin: '0 0 10px',
  },
  sectionTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: 'clamp(1.4rem, 3vw, 2rem)',
    color: 'var(--color-text-primary)',
    margin: '0 0 10px',
  },
  sectionSub: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    color: 'var(--color-text-muted)',
    margin: 0,
  },
  facilityGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '20px',
  },
  facilityCard: {
    background: 'var(--color-black)',
    border: '1px solid var(--color-border)',
    borderRadius: '12px',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0',
  },
  maestraBadge: {
    color: 'var(--color-gold)',
    fontSize: '10px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 700,
    letterSpacing: '.1em',
    textTransform: 'uppercase',
    marginBottom: '10px',
  },
  facilityName: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: '1rem',
    color: 'var(--color-text-primary)',
    margin: '0 0 4px',
  },
  facilityMeta: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '12px',
    color: 'var(--color-text-dim)',
    margin: 0,
  },
  domBadge: {
    background: 'rgba(34,197,94,.1)',
    border: '1px solid rgba(34,197,94,.25)',
    color: '#4ade80',
    fontSize: '10px',
    fontFamily: 'ui-monospace, monospace',
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: '4px',
    flexShrink: 0,
  },
  facilityLink: {
    color: 'var(--color-gold)',
    textDecoration: 'none',
    fontSize: '13px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 600,
  },
  facilityLinkSecondary: {
    color: 'var(--color-text-muted)',
    textDecoration: 'none',
    fontSize: '13px',
    fontFamily: 'Inter, sans-serif',
  },

  // CTA BAND
  ctaBand: {
    background: 'var(--color-black)',
    padding: '80px 48px',
    textAlign: 'center',
  },
  ctaInner: {
    maxWidth: '600px',
    margin: '0 auto',
  },
  ctaTitle: {
    fontFamily: '"Playfair Display", Georgia, serif',
    fontWeight: 700,
    fontSize: 'clamp(1.4rem, 3vw, 2rem)',
    color: 'var(--color-text-primary)',
    margin: '0 0 12px',
  },
  ctaSub: {
    fontFamily: 'Inter, sans-serif',
    fontSize: '14px',
    color: 'var(--color-text-muted)',
    marginBottom: '28px',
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
  },
  btnGhost: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '12px 28px',
    background: 'transparent',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '14px',
    fontFamily: 'Inter, sans-serif',
    fontWeight: 500,
  },
}
