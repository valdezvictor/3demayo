# Sistema-Producto Maguey-Mezcal members (Oaxaca), companies only

`sistema_producto_companies.csv` holds the 140 *persona moral* (company) rows from the public gob.mx member list
(`Padron_de_miembros_Sistema-Producto_Maguey-Mezcal.xlsx`): company name, state, municipality, activity.

- The 1,351 individual (*persona física*) rows are deliberately NOT here: they are full names with a home locality.
- Membership is not NOM-070 certification and not a public listing. Use it to find producers, then verify each one
  from its own page before anything is published.
- `scripts/match_members.py` compares this file with the registry and can queue the unmatched mezcal-active
  companies as research leads (lead_type other, no contact data).

---
## Brand list (Gemini, 16 Dec 2026)
`mezcal_brands_gemini_20261216.csv`: 258 brand rows across the 12 DOM states (`single_palenque_brand` vs `multi_village_bottler`).
It is a LEAD list. URLs are mostly aggregator or press pages. Nothing in it is a verified fact about a palenque.
`scripts/run_match_brands.sh` prints a read-only match report; `--create-leads` queues what the registry lacks
(non-Oaxaca single brands, and one lead per maestro behind a bottler); add `--include-oaxaca-singles` for the Oaxaca ones.
