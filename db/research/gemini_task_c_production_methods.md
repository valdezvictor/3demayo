# Gemini Task C — spirit type and production methods (DRAFT prompt, 2026-12-10)

Paste everything below the line into Gemini (research mode with Google Search on). Run **Step 1 first** and
review its answer before running Step 2. Everything Gemini returns is DRAFT until each quote has been
checked against its cited page; rows that fail the check are discarded, not repaired.

---

You are helping build 3deMayo, a public registry of Mexican agave-spirit producers (palenques, fábricas,
vinatas). I will give you facilities from our database. For each one, research it on the open web and
report only what you can support with a source. A blank is always better than a guess.

## Ground rules

1. Every value needs `source_url` and `quote`: an exact excerpt (max 25 words) copied from that page.
   If you cannot quote it, leave the value `null`. I will check each quote against its URL, and any row
   whose quote is not on the page is rejected.
2. Prefer, in order: the producer's own site or social page, the certifier or regulator, a reputable
   publication or importer page. Mark retailer listings and blogs as `source_type: "retailer"` or `"blog"`.
3. Business and public production information only. No personal phone numbers, personal emails, home
   addresses, or anything about private individuals beyond their public role as maestro or producer.
4. One object per facility `id`. Do not merge facilities, even if two look like the same place. Say so in
   `notes` instead.
5. If a page cannot be opened, or you only saw a search snippet, say so in `notes` and lower `confidence`.
   Do not describe a page you did not read.
6. `confidence` is `high` (the page states it directly), `medium` (clearly implied), or `low` (inferred).

## Controlled vocabulary (use these exact tokens; map synonyms to them)

| field | allowed values |
|---|---|
| `crushing_method` | `tahona`, `mazo`, `desgarradora`, `molino` |
| `fermentation_vessel` | `madera`, `mamposteria`, `cuero`, `acero` |
| `distillation_apparatus` | `alambique`, `olla-de-barro`, `campanilla`, `refrescadera` |
| `distillation_vessel` | `cobre`, `barro`, `acero` |
| `pit_fuel` | `encino`, `mezquite`, `otro` |
| `spirit_type` | `mezcal`, `sotol`, `raicilla`, `bacanora`, `tequila`, `pulque`, `destilado_de_agave`, `other`, `unknown` |

Synonyms: alembique = alambique; clay pot / olla de barro (apparatus) = `olla-de-barro`; olla de barro
(vessel) = `barro`; Egyptian or Chilean mill = `molino`; mechanical shredder = `desgarradora`; stone wheel =
`tahona`; hand mallet = `mazo`. If something does not fit the list, use `null` for the value and describe it
in `detail`. Do not invent new tokens. `*_detail` fields are free text (Spanish or English).

## Step 1 — which spirit does each facility actually make? (run this first)

Some entries in these states may produce **sotol** (a different spirit, made from Dasylirion, with its own
denomination), **raicilla**, or another agave distillate rather than mezcal. For each facility below,
determine `spirit_type`. Do not research production methods yet.

| id | name | municipality | state |
|---|---|---|---|
| 102 | Sotolería Cardenxe / Vinata de Tavo (Maestro Octavio Pacheco) | Coyame del Sotol | Chihuahua |
| 103 | Vinata Flor del Desierto (Maestros Jacobo Jacquez & Gerardo Ruelas) | Madera | Chihuahua |
| 101 | Vinata La Higuera (Maestro Gerardo Ruelas) | Aldama | Chihuahua |
| 104 | Vinata Los Magos / Hacienda de Ángeles | Jiménez | Chihuahua |
| 65 | Fábrica Hacienda Peñuelas / Hidalgo Destilerías | Zempoala | Hidalgo |
| 93 | Fábricas de Zempoala y Apan (collective) | Zempoala | Hidalgo |
| 63 | Local Vinatas de Cardonal / Fábrica Mezcal Villasuso | Cardonal | Hidalgo |
| 57 | Taberna Chacolo | Tuxcacuesco | Jalisco |
| 91 | Taberna La Venenosa Sierra del Tigre | Mazamitla | Jalisco |
| vinata-lumbre-jalisco | Vinata El Paisano / Lumbre (Jalisco) | Autlán de Navarro | Jalisco |
| 90 | Vinata Don Mateo de la Sierra | Morelia (Pino Bonito) | Michoacán |

For `vinata-lumbre-jalisco`, use that slug as the `id` value in your output (its numeric id is not in this table). The site labels it "DOM" although no DOM Mezcal resolution covering Jalisco has been found, so check the denomination claim carefully and quote the source.

Return JSON, one object per row:

```json
{
  "id": 102,
  "spirit_type": "sotol",
  "spirit_type_source_url": "https://…",
  "spirit_type_quote": "exact excerpt, max 25 words",
  "source_type": "producer | regulator | publication | retailer | blog",
  "agave_or_plant_named": "Dasylirion wheeleri",
  "confidence": "high | medium | low",
  "notes": "anything unusual, e.g. collective of several producers, closed, or unreachable pages"
}
```

Rows 63 and 93 are collectives of several producers. Say so rather than picking one.

## Step 2 — production methods (run after reviewing Step 1)

Research only (a) the Oaxaca facilities listed below and (b) Step 1 facilities whose `spirit_type` came out as
`mezcal` or `destilado_de_agave`. Skip every Step 1 row that is `sotol`, `raicilla`, `bacanora`, `tequila`,
`pulque`, `other` or `unknown`. Fill `agave_species` only from a cited source, otherwise return `[]`. Put every
caveat in `notes`. For each facility, return:

```json
{
  "id": 59,
  "crushing_method":        {"value": "tahona", "source_url": "https://…", "quote": "…", "confidence": "high"},
  "crushing_method_detail": "free text, e.g. horse-drawn stone wheel",
  "fermentation_vessel":    {"value": null, "source_url": null, "quote": null, "confidence": null},
  "distillation_apparatus": {"value": "alambique", "source_url": "https://…", "quote": "…", "confidence": "medium"},
  "distillation_vessel":    {"value": "cobre", "source_url": "https://…", "quote": "…", "confidence": "medium"},
  "pit_fuel":               {"value": "encino", "source_url": "https://…", "quote": "…", "confidence": "high"},
  "agave_species": ["Agave angustifolia"],
  "notes": ""
}
```

Oaxaca facilities (all in the Denominación de Origen territory):

| id | name | municipality |
|---|---|---|
| 59 | Palenque Juan Pacheco / The Producer | La Noria, Ejutla |
| 2 | Palenque Familia García / NETA | Logoche, Miahuatlán |
| 10 | Palenque Rambhá / NETA | Miahuatlán |
| 49 | Palenque José Alberto Pablo / Creador | San Bernardo Mixtepec, Zimatlán |
| 55 | Palenque Mezcal de Leyendas | San Dionisio Ocotepec |
| 72 | Palenque Wahaka / San Dionisio | San Dionisio Ocotepec |
| 9 | Palenque Mezcalosfera | San Luis Amatlán |
| 50 | Palenque Logia / Mezcal Amarás | San Pedro Totomachápam |
| 12 | Palenque Don Amado | Santa Catarina Minas |
| 11 | Palenque Real Minero | Santa Catarina Minas |
| 96 | Palenque Tepeztate Santa Catarina Minas | Santa Catarina Minas |
| 53 | Palenque Fidencio / Enrique Jiménez | Santa María Zoquitlán |
| 1 | Palenque Cortés | Santiago Matatlán |
| 51 | Palenque El Búho | Santiago Matatlán |
| 7 | Palenque El Jolgorio / Mezcalero | Santiago Matatlán |
| 4 | Palenque Mal de Amor | Santiago Matatlán |
| 15 | Palenque Mezcaloteca | Sola de Vega |
| 71 | Palenque El Vago / Rezago | Sola de Vega |

Also include any facility from the Step 1 table that Step 1 identified as `mezcal` or `destilado_de_agave`.

Brand names in `name` (after a slash) are the labels that source from that palenque. Report methods for the
**palenque**, and put brand-specific details in `notes`.

## Not in scope for this run (do not research)

- ids 70 and 58: other Rey Campero listings; kept row 106 already has data.
- ids 16 and 60: possible duplicates of 4 (Mal de Amor) and 9 (Mezcalosfera), pending a human check.
- id 95: possible duplicate of 15 (Mezcaloteca) or 51 (El Búho), pending a human check.
- ids 5, 6, 8, 52, 56, 86: retired duplicates.

## When you are done

End with a short list of anything you could not verify, any facility that appears closed or renamed, and any
two ids that look like the same place.
