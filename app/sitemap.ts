// /opt/3demayo/web/app/sitemap.ts
// Dynamic sitemap — covers all static routes + facilities + regiones + brands

import { MetadataRoute } from 'next'
import { getPool } from '@/app/lib/db'

// Always built fresh so new palenques and public brands appear without a redeploy.
export const dynamic = 'force-dynamic'

const BASE = 'https://3demayo.com'

// Static pages with their priority/changefreq
const STATIC: MetadataRoute.Sitemap = [
  { url: BASE,                          lastModified: new Date(), changeFrequency: 'weekly',  priority: 1.0 },
  { url: `${BASE}/palenques`,           lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
  { url: `${BASE}/regiones`,            lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
  { url: `${BASE}/agaves`,              lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
  { url: `${BASE}/silvestre`,           lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  { url: `${BASE}/maestras`,            lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  { url: `${BASE}/guardianes`,          lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  { url: `${BASE}/gastronomy`,          lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  { url: `${BASE}/for-restaurants`,     lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  { url: `${BASE}/blog`,                lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.6 },
  { url: `${BASE}/documental`,          lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
  { url: `${BASE}/palenques-poblanos`,  lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
  { url: `${BASE}/about`,               lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
  { url: `${BASE}/legal`,               lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.2 },
  // Hand-built pages
  { url: `${BASE}/palenques/dmsdelmarques`,    lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
  { url: `${BASE}/en/palenques/dmsdelmarques`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  { url: `${BASE}/productores`,                lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
  { url: `${BASE}/productores/edna-viveros-mendez`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  // English mirror routes
  { url: `${BASE}/en`,                  lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
  { url: `${BASE}/en/palenques`,        lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.8 },
  { url: `${BASE}/en/regiones`,         lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
]

const AGAVE_SLUGS = ["espadin", "tobala", "tobaziche", "madrecuixe", "tepeztate", "arroqueno", "cuishe", "mexicano", "jabali", "bicuishe", "tripón", "coyote", "barril", "sierra-negra", "cupreata", "sacatoro", "papalometl", "pichomel", "pitzometl", "espadilla", "pulquero", "cenizo", "lamparillo", "masparillo", "salmiana", "verde", "americana", "dobadaan"]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pool = getPool()
  try {
    // ── Facility (palenque) detail pages ─────────────────────────────────
    const facResult = await pool.query<{ slug: string; created_at: Date }>(`
      SELECT slug, created_at
      FROM facilities
      WHERE duplicate_of IS NULL
      ORDER BY state, name
    `)

    const facilityUrls: MetadataRoute.Sitemap = facResult.rows.map((row) => ({
      url: `${BASE}/palenques/${row.slug}`,
      lastModified: row.created_at ?? new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    }))

    // English mirror for each facility
    const facilityUrlsEn: MetadataRoute.Sitemap = facResult.rows.map((row) => ({
      url: `${BASE}/en/palenques/${row.slug}`,
      lastModified: row.created_at ?? new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    }))

    // ── Commercial brand pages (future /marcas/[slug]) ────────────────────
    // Included now so they're indexed when pages go live
    const brandResult = await pool.query<{ brand_slug: string; created_at: Date }>(`
      SELECT cb.brand_slug, cb.created_at
      FROM commercial_brands cb
      WHERE cb.show_publicly OR EXISTS (
        SELECT 1 FROM palenque_brand_links pbl JOIN facilities f ON f.id = pbl.palenque_id
        WHERE pbl.brand_id = cb.id AND pbl.link_level <> 'lead' AND f.profile_mode <> 'basic' AND f.duplicate_of IS NULL
      )
      ORDER BY cb.brand_name
    `)

    const brandUrls: MetadataRoute.Sitemap = brandResult.rows.map((row) => ({
      url: `${BASE}/marcas/${row.brand_slug}`,
      lastModified: row.created_at ?? new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    }))

    const agaveUrls: MetadataRoute.Sitemap = AGAVE_SLUGS.map((slug) => ({
      url: `${BASE}/agaves/${encodeURI(slug)}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    }))

    return [
      ...STATIC,
      ...agaveUrls,
      ...facilityUrls,
      ...facilityUrlsEn,
      ...brandUrls,
    ]
  } catch (err) {
    console.error('Sitemap generation error:', err)
    // Fall back to static-only sitemap on DB error
    return STATIC
  }
}
