import { Metadata } from 'next'
import SaveButton from '../../components/SaveButton'
import JsonLd from '../../components/JsonLd'
import { GatedLink } from '../../marcas/Gate'
import { isMember } from '@/lib/member'
import { notFound, permanentRedirect } from 'next/navigation'

interface CommercialBrand {
  id: number; brand_slug: string; brand_name: string;
  website_url: string | null; is_women_led: boolean; relationship_type: string;
}
interface FacilityRecord {
  id: number; slug: string; name: string; facility_type: string | null;
  municipality: string; state: string; country: string | null;
  google_maps_url: string | null; website: string | null; phone: string | null;
  rating: number | null; review_count: number | null;
  crushing_method: string | null; crushing_method_detail: string | null;
  fermentation_vessel: string | null; distillation_vessel: string | null;
  distillation_apparatus: string | null; pit_fuel: string[] | null;
  agave_species: string[] | null; brand_labels: string[] | null;
  highlight_es: string | null; highlight_en: string | null;
  production_note: string | null;
  is_verified: boolean; verified_level?: string; verified_on?: string | null; dom_included: boolean | null;
  dom_eligible_municipality: boolean | null;
  brands: CommercialBrand[];
  redirect_to?: string;
}

async function getFacility(slug: string): Promise<FacilityRecord | null> {
  try {
    const base = process.env.NODE_ENV === 'production' ? 'http://localhost:3003' : 'http://localhost:3000'
    const res = await fetch(`${base}/api/palenques/${slug}`, { next: { revalidate: 3600 } })
    if (!res.ok) return null
    return await res.json()
  } catch { return null }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = await getFacility((await params).slug)
  if (!f || f.redirect_to) return { title: 'Palenque — 3deMayo' }
  return {
    title: `${f.name} — 3deMayo`,
    description: f.highlight_es || f.highlight_en || `Palenque en ${f.municipality}, ${f.state}`
  }
}

const FL: Record<string, string> = { palenque: 'Palenque', fabrica: 'Fábrica', vinata: 'Vinata' }

// Pure server-side check — runs once at render, no hydration mismatch
function isMaestra(f: FacilityRecord): boolean {
  const nameLower = f.name.toLowerCase()
  if (nameLower.includes('maestra') || nameLower.includes('hija') || nameLower.includes('guardiana')) return true
  const highlights = [f.highlight_es ?? '', f.highlight_en ?? '', f.production_note ?? ''].join(' ').toLowerCase()
  if (highlights.includes('maestra')) return true
  if ((f.brands ?? []).some(b => b.is_women_led)) return true
  return false
}

export default async function PalenqueDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const member = isMember() // outbound links (website, map) are for members; the profile itself stays public
  const f = await getFacility((await params).slug)
  if (!f) notFound()
  if (f.redirect_to) permanentRedirect(`/palenques/${f.redirect_to}`)
  const maestra = isMaestra(f)
  const fLabel = FL[f.facility_type ?? ''] ?? (f.facility_type ?? 'Palenque')
  const SITE = (process.env.SITE_URL || 'https://3demayo.com').replace(/\/$/, '')
  // Public facts only: no website, map link or phone number in structured data.
  const ld = [
    { '@context': 'https://schema.org', '@type': 'LocalBusiness', name: f.name, url: `${SITE}/palenques/${f.slug}`,
      ...(f.highlight_es || f.highlight_en ? { description: (f.highlight_es || f.highlight_en || '').slice(0, 500) } : {}),
      address: { '@type': 'PostalAddress', addressLocality: f.municipality, addressRegion: f.state, addressCountry: 'MX' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '3deMayo', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Palenques', item: `${SITE}/palenques` },
      { '@type': 'ListItem', position: 3, name: f.name, item: `${SITE}/palenques/${f.slug}` } ] },
  ]
  return (
    <div suppressHydrationWarning>
      <JsonLd data={ld} />
      <style dangerouslySetInnerHTML={{ __html: `
.gl{background:none;border:0;padding:0;font-family:inherit;cursor:pointer;text-align:left}.gl:hover{text-decoration:underline}button.gl.btn{padding:.55rem 1rem;text-decoration:none}
.gate-back{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:1rem;z-index:100}
.gate-box{background:#14110d;border:1px solid #2a2520;border-radius:12px;padding:1.5rem;max-width:26rem;width:100%;display:flex;flex-direction:column;gap:.8rem;color:#f0ebe0}
.gate-box h3{font-weight:400;font-size:1.25rem;margin:0}.gate-box p{color:#c8bfaa;font-size:.9rem;line-height:1.5;margin:0}
.gate-box input[type=email]{background:#0b0a08;border:1px solid #2a2520;color:#f0ebe0;padding:.7rem .8rem;font-size:1rem;width:100%;box-sizing:border-box}
.gate-chk{display:flex;gap:.5rem;align-items:flex-start;font-size:.85rem;color:#c8bfaa}
.gate-row{display:flex;gap:.75rem;align-items:center}.gate-go{background:#c29418;color:#000;border:0;padding:.65rem 1.2rem;font-weight:600;cursor:pointer}.gate-go:disabled{opacity:.5}
.gate-no{background:none;border:0;color:#8a7f6e;cursor:pointer}.gate-err{color:#e07070!important}.gate-fine{font-size:.75rem!important;color:#8a7f6e!important}.gate-fine a{color:#f59e0b}

        :root{--black:#080808;--bg-card:#141210;--fg:#f0ebe0;--fg-mid:#c8bfaa;--fg-muted:#8a7f6e;--gold:#c29418;--gold-m:#f59e0b;--green:#5a9e6e;--border:#2a2520;color-scheme:dark}
        *{box-sizing:border-box;margin:0;padding:0}
        body{background:var(--black);color:var(--fg);font-family:'Inter',system-ui,sans-serif}
        .wrap{max-width:1200px;margin:0 auto;padding:0 max(16px,1rem)}.hero .wrap{padding-top:1rem}
        .hero{background:linear-gradient(180deg,#1a1510 0%,var(--black) 100%);border-bottom:1px solid var(--border);padding:3rem 0 2.5rem}
        .bc{font-size:.8rem;color:var(--fg-muted);margin-bottom:1.2rem}
        .bc a{color:var(--gold);text-decoration:none}
        .hero-top{display:flex;align-items:flex-start;gap:1.5rem;flex-wrap:wrap}
        .h-name{font-family:'Playfair Display','Georgia',serif;font-size:clamp(1.9rem,5vw,3rem);font-weight:800;letter-spacing:-.02em;color:var(--fg);line-height:1.1;flex:1;min-width:0}
        .m-badge{display:inline-flex;align-items:center;gap:.4rem;padding:.4rem 1rem;border-radius:20px;background:rgba(194,148,24,.12);border:1px solid rgba(194,148,24,.35);color:var(--gold);font-size:.78rem;letter-spacing:.08em;text-transform:uppercase;font-weight:600;white-space:nowrap}
        .f-badge{font-size:.8rem;padding:.3rem .8rem;border-radius:10px;background:#1a2e20;color:#7ec894;border:1px solid #2d5a3d;margin-top:.5rem;display:inline-block}
        .h-loc{color:var(--fg-muted);margin-top:.6rem;font-size:.95rem}
        .h-loc span{color:var(--fg-mid)}
        .h-actions{display:flex;gap:.75rem;flex-wrap:wrap;margin-top:1.5rem}
        .btn{display:inline-flex;align-items:center;gap:.4rem;padding:.55rem 1.1rem;border-radius:8px;font-size:.88rem;text-decoration:none;font-weight:500;transition:opacity .15s;border:none;cursor:pointer}
        .btn:hover{opacity:.85}
        .btn-g{background:var(--gold);color:#000}
        .btn-o{background:transparent;border:1px solid var(--border);color:var(--fg-mid)}
        .btn-o:hover{border-color:var(--gold);color:var(--gold)}
        .content{display:grid;grid-template-columns:1fr 320px;gap:2rem;padding:2.5rem 0 4rem}
        @media(max-width:860px){.content{grid-template-columns:1fr}}
        .sec{margin-bottom:2rem}
        .sec-t{font-family:'Playfair Display','Georgia',serif;font-size:1.1rem;font-weight:700;color:var(--gold);letter-spacing:.02em;margin-bottom:1rem;padding-bottom:.5rem;border-bottom:1px solid var(--border)}
        .desc{font-size:.95rem;color:var(--fg-mid);line-height:1.7}
        .spec{width:100%;border-collapse:collapse}
        .spec tr{border-bottom:1px solid var(--border)}
        .spec tr:last-child{border-bottom:none}
        .spec td{padding:.6rem 0;font-size:.88rem;vertical-align:top}
        .spec td:first-child{color:var(--fg-muted);width:42%;padding-right:1rem}
        .spec td:last-child{color:var(--fg-mid)}
        .chips{display:flex;flex-wrap:wrap;gap:.4rem}
        .chip-a{padding:.3rem .75rem;border-radius:20px;font-size:.78rem;background:rgba(90,158,110,.12);border:1px solid rgba(90,158,110,.3);color:#7ec894}
        .card{background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:1.25rem;margin-bottom:1.25rem}
        .c-label{font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;color:var(--fg-muted);margin-bottom:.75rem}
        .b-row{display:flex;justify-content:space-between;align-items:center;padding:.6rem 0;border-bottom:1px solid var(--border);font-size:.88rem}
        .b-row:last-child{border-bottom:none}
        .b-name{color:var(--fg-mid);font-weight:500}
        .dom-box{text-align:center;padding:1rem;background:rgba(90,158,110,.08);border:1px solid rgba(90,158,110,.2);border-radius:10px;margin-top:1rem}
        .claim-box{margin-top:1.25rem;background:linear-gradient(135deg,#13100b 0%,#0d0c09 100%);border:1px solid rgba(194,148,24,.25);border-radius:12px;padding:1.1rem 1rem;display:flex;flex-direction:column;gap:.6rem}
        .claim-eye{font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold);font-weight:600}
        .claim-body{font-size:.8rem;color:var(--fg-muted);line-height:1.5}
        .btn-claim{display:inline-flex;align-items:center;gap:.35rem;padding:.55rem 1rem;border-radius:8px;background:var(--gold);color:#000;font-weight:700;text-decoration:none;font-size:.8rem;transition:opacity .15s;align-self:flex-start}
        .btn-claim:hover{opacity:.88}
        .back{display:inline-flex;align-items:center;gap:.3rem;font-size:.85rem;color:var(--gold);text-decoration:none;margin-top:1rem}
        .rating-row{display:flex;align-items:center;gap:.5rem;margin-top:.5rem}
        .stars{color:var(--gold-m);font-size:.9rem}
        .rc{font-size:.82rem;color:var(--fg-muted)}
      ` }} />
      <div className="hero">
        <div className="wrap">
          <div className="bc"><a href="/">3deMayo</a> › <a href="/palenques">Palenques</a> › {f.name}</div>
          <div className="hero-top">
            <h1 className="h-name">{f.name}</h1>
            <SaveButton kind="palenque" slug={f.slug} />
            {maestra && (
              <span className="m-badge" suppressHydrationWarning>✦ Maestra Mezcalera</span>
            )}
          </div>
          <div><span className="f-badge">{fLabel}</span></div>
          <p className="h-loc"><span>{f.municipality}</span> · {f.state}</p>
          {f.rating != null && (
            <div className="rating-row" suppressHydrationWarning>
              <span className="stars" suppressHydrationWarning>{'★'.repeat(Math.min(5,Math.max(0,Math.round(Number(f.rating)))))  }{'☆'.repeat(5-Math.min(5,Math.max(0,Math.round(Number(f.rating)))))}</span>
              <span className="rc">{f.rating.toFixed(1)}{f.review_count ? ` (${f.review_count} reseñas)` : ''}</span>
            </div>
          )}
          <div className="h-actions">
            {f.website && <GatedLink href={f.website} member={member} label="🌐 Sitio Web" className="btn btn-g" />}
            {f.google_maps_url && <GatedLink href={f.google_maps_url} member={member} label="📍 Ver en Mapa" className="btn btn-o" />}
            <a className="btn btn-o" href="/palenques">← Todos los Palenques</a>
          </div>
        </div>
      </div>
      <div className="wrap">
        <div className="content">
          <div>
            {(f.highlight_es || f.highlight_en) && (
              <div className="sec"><h2 className="sec-t">Acerca de este Palenque</h2>
              <p className="desc">{f.highlight_es || f.highlight_en}</p></div>
            )}
            {f.production_note && (
              <div className="sec"><h2 className="sec-t">Proceso</h2>
              <p className="desc">{f.production_note}</p></div>
            )}
            {f.agave_species && f.agave_species.length > 0 && (
              <div className="sec"><h2 className="sec-t">Especies de Agave</h2>
              <div className="chips">{f.agave_species.map((sp: string) => <span key={sp} className="chip-a">{sp}</span>)}</div></div>
            )}
            <div className="sec"><h2 className="sec-t">Proceso de Producción</h2>
              <table className="spec"><tbody>
                {f.facility_type && <tr><td>Tipo</td><td>{FL[f.facility_type] ?? f.facility_type}</td></tr>}
                {f.crushing_method && <tr><td>Molienda</td><td>{f.crushing_method}{f.crushing_method_detail ? ` — ${f.crushing_method_detail}` : ''}</td></tr>}
                {f.fermentation_vessel && <tr><td>Fermentación</td><td>{f.fermentation_vessel}</td></tr>}
                {f.distillation_vessel && <tr><td>Destilación</td><td>{f.distillation_vessel}</td></tr>}
                {f.distillation_apparatus && <tr><td>Aparato</td><td>{f.distillation_apparatus}</td></tr>}
                {f.pit_fuel && f.pit_fuel.length > 0 && <tr><td>Combustible</td><td>{f.pit_fuel.join(', ')}</td></tr>}
                <tr><td>Municipio</td><td>{f.municipality}, {f.state}</td></tr>
                <tr><td>Verificado</td><td>{verifiedLabel(f)}</td></tr>
                {f.dom_included && <tr><td>DOM</td><td>✓ Denominación de Origen</td></tr>}
              </tbody></table>
            </div>
            {f.brand_labels && f.brand_labels.length > 0 && (
              <div className="sec"><h2 className="sec-t">Marcas Producidas</h2>
              <div className="chips">{f.brand_labels.map((b: string) => <span key={b} className="chip-a" style={{background:'rgba(194,148,24,.1)',borderColor:'rgba(194,148,24,.3)',color:'#f59e0b'}}>{b}</span>)}</div></div>
            )}
          </div>
          <aside>
            {f.brands && f.brands.length > 0 && (
              <div className="card"><p className="c-label">Marcas Comerciales</p>
              {f.brands.map((b: CommercialBrand) => (
                <div className="b-row" key={b.id}>
                  <span className="b-name"><a href={`/marcas/${b.brand_slug}`} style={{color:'inherit',textDecoration:'none'}}>{b.brand_name}</a></span>
                  {b.is_women_led && <span style={{width:'8px',height:'8px',borderRadius:'50%',background:'var(--gold)',display:'inline-block'}} />}
                </div>
              ))}</div>
            )}
            {(f.website || f.phone || f.google_maps_url) && (
              <div className="card"><p className="c-label">Contacto</p>
              {f.website && <div style={{marginBottom:'.5rem'}}><GatedLink href={f.website} member={member} label={`🌐 ${f.website.replace(/^https?:\/\//,'')}`} style={{color:'#f59e0b',fontSize:'.85rem',textDecoration:'none'}} /></div>}
              {f.phone && <div style={{fontSize:'.85rem',color:'#c8bfaa',marginBottom:'.5rem'}}>📞 {f.phone}</div>}
              {f.google_maps_url && <GatedLink href={f.google_maps_url} member={member} label="📍 Google Maps →" style={{display:'block',fontSize:'.85rem',color:'#7ec894',textDecoration:'none'}} />}
              </div>
            )}
            {f.dom_included && (
              <div className="dom-box"><span style={{fontSize:'1.5rem',display:'block',marginBottom:'.4rem'}}>🏷️</span>
              <p style={{fontSize:'.82rem',color:'#7ec894'}}>Denominación de Origen Mezcal</p></div>
            )}
            <div className="claim-box">
              <p className="claim-eye">¿Es tu palenque?</p>
              <p className="claim-body">Reclama tu perfil y cuéntale al mundo tu historia — agaves, proceso y región.</p>
              <a className="btn-claim" href={`/reclamar-palenque?palenque=${encodeURIComponent(f.slug)}`}>✦ Reclamar este Perfil</a>
            </div>
            <a className="back" href="/palenques">← Regresar al Registro</a>
          </aside>
        </div>
      </div>
    </div>
  )
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const VERIFIED_BY: Record<string, string> = { site: 'en su sitio web', producer: 'con el productor', certificate: 'con certificado' }
function verifiedLabel(f: { is_verified: boolean; verified_level?: string; verified_on?: string | null }): string {
  const by = VERIFIED_BY[f.verified_level || '']
  if (!by) return f.is_verified ? '✓ Verificado' : 'No verificado'
  const m = /^(\d{4})-(\d{2})$/.exec(f.verified_on || '')
  return `✓ Verificado ${by}` + (m ? ` · ${MESES[Number(m[2]) - 1]} ${m[1]}` : '')
}
