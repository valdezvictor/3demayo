// Production-method fields the AI may propose, with the same controlled vocabulary the registry uses.
// A method finding is only "supported" when the producer's own quote contains a word for that token.
export const METHOD_FIELDS = ["crushing_method", "fermentation_vessel", "distillation_apparatus", "distillation_vessel", "pit_fuel", "agave_species"] as const
export type MethodField = (typeof METHOD_FIELDS)[number]
export const isMethodField = (f: string): f is MethodField => (METHOD_FIELDS as readonly string[]).includes(f)

// agave_species is free text (a Latin name), so it has no token list.
export const VOCAB: Record<Exclude<MethodField, "agave_species">, string[]> = {
  crushing_method: ["tahona", "mazo", "desgarradora", "molino"],
  fermentation_vessel: ["madera", "mamposteria", "cuero", "acero"],
  distillation_apparatus: ["alambique", "olla-de-barro", "campanilla", "refrescadera"],
  distillation_vessel: ["cobre", "barro", "acero"],
  pit_fuel: ["encino", "mezquite", "otro"],
}
// Fields stored as a single value, and fields stored as a list.
export const ARRAY_FIELDS: MethodField[] = ["pit_fuel", "agave_species"]

const KEYWORDS: Record<string, RegExp> = {
  tahona: /tahona|stone wheel|rueda de piedra/i,
  mazo: /\bmazo|\bmaza\b|mallet|wooden bat|baseball bat|hand[- ]?(mash|crush|shred)/i,
  desgarradora: /desgarradora|shredder/i,
  molino: /molino|\bmill\b|egyptian|chilean/i,
  madera: /madera|wood|oak|encino|roble|pino|cedro|cypress|pine/i,
  mamposteria: /mamposter|masonry|stone tank|brick|piedra/i,
  cuero: /cuero|hide|leather/i,
  acero: /acero|steel|stainless|inox/i,
  alambique: /alambique|alembique|alembic|pot still|\bstill\b/i,
  "olla-de-barro": /olla.{0,12}barro|clay pot|earthenware|clay still|clay alembic|clay stills/i,
  campanilla: /campanilla/i,
  refrescadera: /refrescadera/i,
  cobre: /cobre|copper/i,
  barro: /barro|clay|earthen/i,
  encino: /encino|\boak\b/i,
  mezquite: /mezquite|mesquite/i,
}

// Words like "oak" or "clay" show up in many sentences, so for those fields the quote must also be about the right step.
const CONTEXT: Partial<Record<MethodField, RegExp>> = {
  pit_fuel: /le[ñn]a|fuel|firewood|\bburn|quem|horno|oven|\bpit\b|fogata|combust|wood-fired|smok/i,
  fermentation_vessel: /ferment|tina|\bvat|tank|tanque|cuba|pila|barrica|barril|cask/i,
  distillation_vessel: /destil|distill|alambique|\bstill|olla|campanilla|refrescadera|alembic/i,
}

// True when the value is a vocabulary token and the quote really says it. Values outside the vocabulary
// are returned as "not applicable" (null) so they can still be shown but never applied.
export function methodSupported(field: MethodField, value: string, quote: string): boolean | null {
  if (field === "agave_species") {
    const words = value.toLowerCase().split(/\s+/).filter(w => w.length >= 5 && w !== "agave")
    return words.length > 0 && words.every(w => quote.toLowerCase().includes(w))
  }
  const v = value.toLowerCase()
  if (!VOCAB[field].includes(v)) return null
  if (v === "otro") return CONTEXT[field] ? CONTEXT[field]!.test(quote) : true
  if (CONTEXT[field] && !CONTEXT[field]!.test(quote)) return false
  return KEYWORDS[v] ? KEYWORDS[v].test(quote) : false
}
