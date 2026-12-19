// Public brand queries. Only an explicit column list leaves the server: never contact_*, us_importer, certification, notes.
// A link is public when its level is above 'lead' AND the listing is a full (not basic), non-duplicate profile.
export const PUBLIC_LINK = `l.link_level <> 'lead' AND f.profile_mode <> 'basic' AND f.duplicate_of IS NULL`
// Joined public links. A brand is public when it has one of these OR the admin switched "show publicly" on.
export const PUBLIC_JOIN = `LEFT JOIN (palenque_brand_links l JOIN facilities f ON f.id = l.palenque_id AND ${PUBLIC_LINK}) ON l.brand_id = cb.id`
export const BRAND_PUBLIC = `(cb.show_publicly OR l.palenque_id IS NOT NULL)`
export const N = (col: string) => `translate(lower(${col}),'áéíóúüñ','aeiouun')`
export const normQ = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n").trim()

export interface BrandPalenque { slug: string; name: string; municipality: string; state: string; maestro_name: string | null; expressions: string[] | null; link_level: string; source_url: string | null }
export interface BrandPublic {
  brand_slug: string; brand_name: string; brand_type: string | null; website_url: string | null
  facebook_url: string | null; instagram_url: string | null; is_women_led: boolean | null
  description_es?: string | null; description_en?: string | null
  palenques: BrandPalenque[]
  expressions?: BrandExpression[]
}
export interface BrandExpression { id: number; name: string; species: string[] | null; age_min: number | null; age_max: number | null; abv: number | null; palenque_slug: string | null; palenque_name: string | null; source_url: string | null; image_url: string | null; image_alt: string | null }
export const BRAND_COLS = `cb.brand_slug, cb.brand_name, cb.brand_type, cb.website_url, cb.facebook_url, cb.instagram_url, cb.is_women_led, cb.description_es, cb.description_en,
  f.slug AS f_slug, f.name AS f_name, f.municipality, f.state, l.maestro_name, l.expressions, l.link_level, l.source_url AS link_source`

export function groupBrands(rows: any[]): BrandPublic[] {
  const out = new Map<string, BrandPublic>()
  for (const r of rows) {
    let b = out.get(r.brand_slug)
    if (!b) {
      b = { brand_slug: r.brand_slug, brand_name: r.brand_name, brand_type: r.brand_type, website_url: r.website_url, facebook_url: r.facebook_url, instagram_url: r.instagram_url, is_women_led: r.is_women_led, description_es: r.description_es, description_en: r.description_en, palenques: [] }
      out.set(r.brand_slug, b)
    }
    if (r.f_slug) b.palenques.push({ slug: r.f_slug, name: r.f_name, municipality: r.municipality, state: r.state, maestro_name: r.maestro_name, expressions: r.expressions, link_level: r.link_level, source_url: r.link_source })
  }
  return Array.from(out.values())
}
