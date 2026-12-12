// A listing in 'basic' profile mode shows only its name, type, place and production facts.
// Contact info, brands, ratings and story text are hidden in SQL, so they never leave the server.
export const HIDE_WHEN_BASIC = ["website", "phone", "google_maps_url", "brand_labels", "rating", "review_count", "highlight_es", "highlight_en", "production_note"] as const

// pub("website") -> CASE WHEN f.profile_mode = 'basic' THEN NULL ELSE f.website END AS website
export function pub(col: (typeof HIDE_WHEN_BASIC)[number], as?: string, alias = "f"): string {
  return `CASE WHEN ${alias}.profile_mode = 'basic' THEN NULL ELSE ${alias}.${col} END AS ${as ?? col}`
}
