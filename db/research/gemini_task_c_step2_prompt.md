# Gemini Task C, Step 2: production methods (DRAFT prompt, 2026-12-10)

Paste everything inside the code block into Gemini (research mode with Search on). Everything Gemini returns
is DRAFT until each quote has been checked against its cited page; rows that fail the check are discarded.
Step 1 results (spirit type) are in the session notes: only id 90 outside Oaxaca is confirmed as mezcal.

Run 1 (2026-12-10): Gemini returned all values as null for all 19 rows because it saw only search snippets and
could not open pages. Its notes list candidate domains per facility; those are leads, not evidence.

```
You are helping build 3deMayo, a public registry of Mexican agave-spirit producers (palenques, fábricas,
vinatas). I will give you facilities from our database. For each one, research how it makes its spirit and
report only what you can support with a source. A blank is always better than a guess.

GROUND RULES

1. Every value needs `source_url` and `quote`: one unbroken passage of at most 25 words, copied exactly from
   a page you actually opened. Do not join separate bullets or sentences into one quote, do not use a page
   title or a product name as a quote, and do not paraphrase. If you cannot quote it, return `null`. I will
   check every quote against its URL, and any row whose quote is not on the page is rejected.
2. Do NOT use 3demayo.com as a source. Prefer, in order: the producer's own site or social page, the
   certifier or regulator, a reputable publication or importer page. Mark retailer listings and blogs with
   `source_type`: "retailer" or "blog".
3. Business and public production information only. No personal phone numbers, emails, home addresses, or
   anything about private individuals beyond their public role as maestro or producer.
4. One object per facility `id`. Do not merge facilities, even if two look like the same place. Say so in
   `notes` instead.
5. If you could not open a page, or you only saw a search snippet, say so in `notes`, set that value to
   `null`, and do not describe the page.
6. `confidence`: "high" = the page states it directly; "medium" = clearly implied; "low" = inferred. Do not
   return low-confidence values if a quote is missing; return `null` instead.
7. `agave_species` is only for botanical species names (for example "Agave angustifolia", "Agave karwinskii").
   Product names, bottle labels and common names alone (Espadín, Tobalá, Alto, Manso) are not species; if a
   page gives only a common name, put it in `notes` and leave `agave_species` as [].
8. Report methods for the palenque itself. Put brand-specific details in `notes`.

CONTROLLED VOCABULARY (use these exact tokens; map synonyms to them)

| field | allowed values |
|---|---|
| crushing_method | tahona, mazo, desgarradora, molino |
| fermentation_vessel | madera, mamposteria, cuero, acero |
| distillation_apparatus | alambique, olla-de-barro, campanilla, refrescadera |
| distillation_vessel | cobre, barro, acero |
| pit_fuel | encino, mezquite, otro |

Synonyms: alembique = alambique; clay pot / olla de barro (as apparatus) = olla-de-barro; olla de barro (as
vessel) = barro; Egyptian or Chilean mill = molino; mechanical shredder = desgarradora; stone wheel = tahona;
hand mallet = mazo. If something does not fit the list, use null for the value and describe it in the
`*_detail` field or `notes`. Do not invent new tokens.

TASK

For each facility in the table below, return one JSON object in this shape:

{
  "id": 59,
  "crushing_method":        {"value": "tahona", "source_url": "https://…", "quote": "…", "source_type": "producer | regulator | publication | retailer | blog", "confidence": "high"},
  "crushing_method_detail": "free text, or null",
  "fermentation_vessel":    {"value": null, "source_url": null, "quote": null, "source_type": null, "confidence": null},
  "distillation_apparatus": {"value": "alambique", "source_url": "https://…", "quote": "…", "source_type": "…", "confidence": "medium"},
  "distillation_vessel":    {"value": "cobre", "source_url": "https://…", "quote": "…", "source_type": "…", "confidence": "medium"},
  "pit_fuel":               {"value": "encino", "source_url": "https://…", "quote": "…", "source_type": "…", "confidence": "high"},
  "agave_species": [],
  "agave_species_source_url": null,
  "agave_species_quote": null,
  "notes": ""
}

Return a JSON array with one object per row, in the same order as the table.

FACILITIES (all Oaxaca palenques except id 90, which is in Michoacán)

| id | name | municipality | state |
|---|---|---|---|
| 59 | Palenque Juan Pacheco / The Producer | La Noria, Ejutla | Oaxaca |
| 2 | Palenque Familia García / NETA | Logoche, Miahuatlán | Oaxaca |
| 10 | Palenque Rambhá / NETA | Miahuatlán | Oaxaca |
| 49 | Palenque José Alberto Pablo / Creador | San Bernardo Mixtepec, Zimatlán | Oaxaca |
| 55 | Palenque Mezcal de Leyendas | San Dionisio Ocotepec | Oaxaca |
| 72 | Palenque Wahaka / San Dionisio | San Dionisio Ocotepec | Oaxaca |
| 9 | Palenque Mezcalosfera | San Luis Amatlán | Oaxaca |
| 50 | Palenque Logia / Mezcal Amarás | San Pedro Totomachápam | Oaxaca |
| 12 | Palenque Don Amado | Santa Catarina Minas | Oaxaca |
| 11 | Palenque Real Minero | Santa Catarina Minas | Oaxaca |
| 96 | Palenque Tepeztate Santa Catarina Minas | Santa Catarina Minas | Oaxaca |
| 53 | Palenque Fidencio / Enrique Jiménez | Santa María Zoquitlán | Oaxaca |
| 1 | Palenque Cortés | Santiago Matatlán | Oaxaca |
| 51 | Palenque El Búho | Santiago Matatlán | Oaxaca |
| 7 | Palenque El Jolgorio / Mezcalero | Santiago Matatlán | Oaxaca |
| 4 | Palenque Mal de Amor | Santiago Matatlán | Oaxaca |
| 15 | Palenque Mezcaloteca | Sola de Vega | Oaxaca |
| 71 | Palenque El Vago / Rezago | Sola de Vega | Oaxaca |
| 90 | Vinata Don Mateo de la Sierra | Morelia (Pino Bonito) | Michoacán |

Do NOT research these ids: 70, 58, 16, 60, 95, 5, 6, 8, 52, 56, 86 (duplicates or retired).

WHEN YOU ARE DONE

After the JSON array, add a short list of: facilities where you found no usable source, any facility that
appears closed or renamed, any two ids that look like the same place, and any page you could not open. Base
this only on what you saw during this run.
```
