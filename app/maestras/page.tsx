// /opt/3demayo/web/app/maestras/page.tsx — v2
// Uses /api/maestras endpoint, suppressHydrationWarning throughout, Claim CTA

import { Metadata } from 'next'
import Link from 'next/link'

// Not prerendered: the list comes from our own API, and a build-time fetch can cache an empty page.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Las Guardianas del Maguey — Maestras Mezcaleras | 3deMayo',
  description: 'El registro de maestras mezcaleras de México. Mujeres que preservan el arte ancestral del mezcal en Oaxaca, Puebla, Guerrero y más.',
}

interface MaestraRecord {
  id: number; slug: string; name: string; facility_type: string | null;
  municipality: string; state: string;
  agave_species: string[] | null; brand_labels: string[] | null;
  highlight_es: string | null; highlight_en: string | null;
  is_verified: boolean; rating: number | null;
}

async function getMaestras(): Promise<MaestraRecord[]> {
  try {
    const base = process.env.NODE_ENV === 'production' ? 'http://localhost:3003' : 'http://localhost:3000'
    const res = await fetch(`${base}/api/maestras`, { next: { revalidate: 600 } })
    if (!res.ok) return []
    const data = await res.json()
    return data.items ?? []
  } catch { return [] }
}

function uniqueStates(maestras: MaestraRecord[]): number {
  return Array.from(new Set(maestras.map(m => m.state).filter(Boolean))).length
}

function uniqueAgave(maestras: MaestraRecord[]): number {
  const all: string[] = []
  maestras.forEach(m => { if (m.agave_species) all.push(...m.agave_species) })
  return Array.from(new Set(all)).length
}

export default async function MaestrasPage() {
  const maestras = await getMaestras()
  const stateCount = uniqueStates(maestras)
  const agaveCount = uniqueAgave(maestras)

  return (
    <div suppressHydrationWarning>
      <style dangerouslySetInnerHTML={{ __html: `
        :root{--black:#080808;--bg-card:#141210;--fg:#f0ebe0;--fg-mid:#c8bfaa;--fg-muted:#8a7f6e;--gold:#c29418;--gold-m:#f59e0b;--green:#5a9e6e;--border:#2a2520;color-scheme:dark}
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:var(--black);color:var(--fg);font-family:'Inter',system-ui,sans-serif}
        .wrap{max-width:1200px;margin:0 auto;padding:0 max(16px,1rem)}
        .hero{background:linear-gradient(180deg,#1a1308 0%,var(--black) 100%);border-bottom:1px solid var(--border);padding:4rem 0 3rem;text-align:center}
        .eyebrow{font-size:.78rem;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:1rem;display:block}
        .hero h1{font-family:'Playfair Display','Georgia',serif;font-size:clamp(2rem,6vw,3.8rem);font-weight:800;line-height:1.1;letter-spacing:-.02em;color:var(--fg);margin-bottom:1.2rem}
        .hero h1 em{color:var(--gold);font-style:normal}
        .hero-sub{font-size:1.05rem;color:var(--fg-muted);max-width:600px;margin:0 auto 2rem;line-height:1.6}
        .stats{display:flex;justify-content:center;gap:2.5rem;flex-wrap:wrap;margin-top:2rem}
        .stat{text-align:center}
        .stat-num{font-family:'Playfair Display','Georgia',serif;font-size:2rem;font-weight:700;color:var(--gold);display:block}
        .stat-label{font-size:.78rem;color:var(--fg-muted);letter-spacing:.05em}
        .section{padding:3rem 0}
        .sec-eye{font-size:.75rem;letter-spacing:.15em;text-transform:uppercase;color:var(--gold);display:block;margin-bottom:.5rem}
        .sec-t{font-family:'Playfair Display','Georgia',serif;font-size:clamp(1.4rem,3vw,2rem);font-weight:700;color:var(--fg);margin-bottom:1.5rem}
        .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:1.25rem}
        .card-link{background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:1.25rem;text-decoration:none;color:inherit;transition:border-color .15s,transform .15s;display:flex;flex-direction:column;gap:.6rem}
        .card-link:hover{border-color:var(--gold);transform:translateY(-2px)}
        .card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:.5rem}
        .rn{font-weight:600;font-size:.95rem;color:var(--fg)}
        .ftype{font-size:.7rem;padding:.2rem .5rem;border-radius:8px;background:rgba(194,148,24,.1);border:1px solid rgba(194,148,24,.25);color:var(--gold);white-space:nowrap;flex-shrink:0}
        .rl{font-size:.8rem;color:var(--fg-muted)}
        .rd{font-size:.82rem;color:var(--fg-muted);line-height:1.5;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
        .ac{padding:.2rem .55rem;border-radius:20px;background:rgba(90,158,110,.12);border:1px solid rgba(90,158,110,.3);color:#7ec894}
        .m-badge{display:inline-flex;align-items:center;gap:.35rem;padding:.25rem .65rem;border-radius:20px;background:rgba(194,148,24,.12);border:1px solid rgba(194,148,24,.3);color:var(--gold);font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;font-weight:600}
        .empty{text-align:center;padding:3rem;color:var(--fg-muted);font-size:.9rem}

        /* ── CLAIM CTA SECTION ── */
        .claim-cta{margin:0 0 4rem;background:linear-gradient(135deg,#13100b 0%,#0d0c09 100%);border:1px solid rgba(194,148,24,.2);border-radius:16px;padding:2.5rem 2rem;display:grid;grid-template-columns:1fr auto;gap:2rem;align-items:center}
        @media(max-width:640px){.claim-cta{grid-template-columns:1fr;text-align:center}}
        .claim-label{font-size:.72rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:.5rem;display:block}
        .claim-title{font-family:'Playfair Display','Georgia',serif;font-size:1.35rem;font-weight:700;color:var(--fg);margin-bottom:.5rem;line-height:1.3}
        .claim-body{font-size:.88rem;color:var(--fg-muted);line-height:1.6;max-width:520px}
        .claim-actions{display:flex;flex-direction:column;gap:.6rem;align-items:flex-end}
        @media(max-width:640px){.claim-actions{align-items:center}}
        .btn-claim{display:inline-flex;align-items:center;gap:.45rem;padding:.65rem 1.4rem;border-radius:9px;background:var(--gold);color:#000;font-weight:700;text-decoration:none;font-size:.88rem;transition:opacity .15s;white-space:nowrap}
        .btn-claim:hover{opacity:.88}
        .btn-learn{display:inline-flex;align-items:center;gap:.35rem;padding:.6rem 1.2rem;border-radius:9px;border:1px solid var(--border);color:var(--fg-muted);font-size:.82rem;text-decoration:none;transition:border-color .15s,color .15s;white-space:nowrap}
        .btn-learn:hover{border-color:var(--gold);color:var(--gold)}
        .claim-trust{font-size:.72rem;color:var(--fg-muted);margin-top:.3rem;text-align:right}
        @media(max-width:640px){.claim-trust{text-align:center}}
      ` }} />

      {/* HERO */}
      <div className="hero">
        <div className="wrap">
          <span className="eyebrow">Registro de Productoras</span>
          <h1>Las Guardianas<br /><em>del Maguey</em></h1>
          <p className="hero-sub">
            Mujeres maestras mezcaleras que preservan el arte ancestral de la destilación.
            Productoras de agave silvestre en Oaxaca, Puebla, Guerrero y más.
          </p>
          <div className="stats" suppressHydrationWarning>
            <div className="stat">
              <span className="stat-num" suppressHydrationWarning>{maestras.length > 0 ? maestras.length : '—'}</span>
              <span className="stat-label">Registradas</span>
            </div>
            <div className="stat">
              <span className="stat-num" suppressHydrationWarning>{stateCount > 0 ? stateCount : '—'}</span>
              <span className="stat-label">Estados</span>
            </div>
            <div className="stat">
              <span className="stat-num" suppressHydrationWarning>{agaveCount > 0 ? agaveCount : '—'}</span>
              <span className="stat-label">Especies de Agave</span>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        {/* REGISTRY */}
        <div className="section">
          <span className="sec-eye">Registro Oficial</span>
          <h2 className="sec-t">Maestras Mezcaleras</h2>

          {maestras.length === 0 ? (
            <div className="empty">
              <p>El registro está en construcción.</p>
              <p style={{marginTop:'.5rem',fontSize:'.8rem'}}>¿Eres maestra mezcalera? Regístra tu palenque abajo.</p>
            </div>
          ) : (
            <div className="grid">
              {maestras.map(m => {
                const fLabel = m.facility_type === 'vinata' ? 'Vinata' : m.facility_type === 'fabrica' ? 'Fábrica' : 'Palenque'
                return (
                  <Link key={m.slug} href={`/palenques/${m.slug}`} className="card-link">
                    <div className="card-top">
                      <span className="rn">{m.name}</span>
                      <span className="ftype">{fLabel}</span>
                    </div>
                    <p className="rl">📍 {m.municipality}, {m.state}</p>
                    {(m.highlight_es || m.highlight_en) && (
                      <p className="rd">{m.highlight_es || m.highlight_en}</p>
                    )}
                    {m.agave_species && m.agave_species.length > 0 && (
                      <div style={{display:'flex',flexWrap:'wrap',gap:'.3rem'}}>
                        {m.agave_species.slice(0,4).map(a => (
                          <span key={a} className="ac" style={{fontSize:'.68rem'}}>{a}</span>
                        ))}
                      </div>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* CLAIM CTA */}
        <div className="claim-cta">
          <div>
            <span className="claim-label">Para Maestras Mezcaleras</span>
            <h2 className="claim-title">¿Tu palenque no está en el registro?</h2>
            <p className="claim-body">
              Reclamá tu perfil y cuéntale al mundo tu historia — el agave que trabajas,
              tu proceso, tu región. El registro es gratuito para maestras mezcaleras
              verificadas. Oaxaca · Puebla · Guerrero · Michoacán · Sonora.
            </p>
          </div>
          <div className="claim-actions">
            <a className="btn-claim" href="/register">✦ Reclamar mi Palenque</a>
            <a className="btn-learn" href="/palenques">Explorar el registro →</a>
            <span className="claim-trust">Verificación gratuita · Sin compromiso</span>
          </div>
        </div>
      </div>
    </div>
  )
}
