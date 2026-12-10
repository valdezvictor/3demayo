# DOM Mezcal territory — draft notes (2026-12-10)

`dom_territory_DRAFT.csv` lists where the Denominación de Origen Mezcal applies, built from the official
DOF resolutions rather than from Gemini's summary. **It is a draft.** The `how_verified` column says for each
row whether the list was read in full from the resolution text or only recited by a later document.

The DOF site (`dof.gob.mx`) refuses automated fetches, so DOF text was read through COMERCAM-hosted copies,
IMPI-hosted PDFs and the government's `sidof` document service. Where a page was cut off before the
resolutive section, the row says so.

## Chronology (what the sources show)

| date (DOF) | change | basis |
|---|---|---|
| 1994-11-28 | Original: Guerrero, Oaxaca, Durango, San Luis Potosí, Zacatecas | recited in the 2015-12-24 text ("la región comprendida por los estados de ...") |
| 2001-11-29 | Guanajuato: San Felipe | recited in 2015 text; 2001 text not read |
| 2003-03-03 | Tamaulipas: 11 municipalities | WIPO Lex text; resolutive section not visible |
| 2012-11-22 | Michoacán: 29 municipalities | read in full |
| 2015-10-02 | Guanajuato: San Luis de la Paz | recited in 2015-12-24 text; DOF note not readable |
| 2015-12-24 | Puebla: 115 municipalities | read in full, count matches |
| 2018-08-08/09 | Aguascalientes (7), México (15), Morelos (23), Puebla: Xochiltepec | challenged in court; Aguascalientes suspended Dec 2018 |
| 2025 | Aguascalientes (DOF 2025-04-28), Morelos, México (Nov 2025) re-issued | documents recite the 2018 resolutions as challenged |
| 2025-09-24 | Michoacán: Taretán | read in full |
| 2026 (Apr–May) | Guanajuato: Comonfort, Dolores Hidalgo, San José Iturbide, Tierra Blanca | exact DOF day not read |
| 2026-10-21 | Sinaloa: Mazatlán, Rosario, Concordia, San Ignacio | DOF issue index and resolution text; signed 2026-09-17 |

## Where this differs from Gemini's Task A output

- **Sinaloa date.** Gemini gave 2021. The final resolution is DOF 2026-10-21. The 2021-10-12 DOF note it cited
  is the application stage (it refers to a 2020 extract), not the final resolution.
- **Missing states and municipalities.** Gemini left out Tamaulipas, Michoacán (29 + Taretán), San Luis de la Paz,
  and the four 2026 Guanajuato additions.
- **Original five states.** Gemini marked them `full_state`. The 2015 DOF text supports that wording, so that
  part of its table was reasonable. (An earlier note in this project doubted it; that doubt was wrong.)
- **No municipality or INEGI data.** Gemini's municipality and INEGI columns were empty.
- **Garbled URLs** for México and Morelos, and generic IMPI index pages used as the "source" for most rows.

## What is NOT established

- **1994 operative text** has not been read. "Whole state" rests on the later recital.
- **Resolutive sections** were not visible for Tamaulipas, Aguascalientes, México, Morelos, Guanajuato (2026).
  The lists come from the considerations or the resolution body.
- **Current legal effect** of the 2018 expansions after the court challenges. Aguascalientes, México, Morelos and
  Puebla (Xochiltepec) need a status check. Do not state a municipality is "in the DOM" on the site for these
  until that is done.
- **Exact DOF dates** for the 2025 re-issues of Morelos and México, and for Guanajuato 2026.
- **INEGI codes** (`inegi_cve_ent`, `inegi_cve_mun`) are blank. The `inegi_official_name` column holds INEGI's
  spelling, checked against a public municipality-name list. Six DOF spellings differ from INEGI's
  (for example "Acatlán de Osorio" vs "Acatlán"; "Santiago Mihuatlán" appears to be a typo for "Miahuatlán").
- **States absent from the table.** No amendment covering Chihuahua, Hidalgo or Jalisco was found. That is
  evidence of absence, not proof; check COMERCAM's current territory page before relying on it.

## Using it with `facilities`

- A `whole_state` row applies to every facility in that state.
- A `municipality` row matches on `inegi_official_name`, accent-insensitive. Facility municipality values such as
  "Madero (Etúcuaro)" or "Morelia (Pino Bonito)" need cleaning before they match.
- Suggested `dom_status` mapping: `in_dom` for a match, `outside_dom` for a state or municipality with no match,
  `unknown` while a row's legal status is unresolved (see above). Compare with the existing `dom_included` flags,
  which conflict with each other on about 12 rows.
