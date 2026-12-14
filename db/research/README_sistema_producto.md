# Sistema-Producto Maguey-Mezcal members (Oaxaca), companies only

`sistema_producto_companies.csv` holds the 140 *persona moral* (company) rows from the public gob.mx member list
(`Padron_de_miembros_Sistema-Producto_Maguey-Mezcal.xlsx`): company name, state, municipality, activity.

- The 1,351 individual (*persona física*) rows are deliberately NOT here: they are full names with a home locality.
- Membership is not NOM-070 certification and not a public listing. Use it to find producers, then verify each one
  from its own page before anything is published.
- `scripts/match_members.py` compares this file with the registry and can queue the unmatched mezcal-active
  companies as research leads (lead_type other, no contact data).
