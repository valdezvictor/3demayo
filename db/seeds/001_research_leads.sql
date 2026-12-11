-- 001_research_leads.sql  (seed)  2026-12-10
-- Opening work queue from the Task C research. Public source pages and questions only; NO contact data.
-- Requires migration 004. Idempotent: lead_key is unique, so re-running adds nothing.
-- Run:  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/seeds/001_research_leads.sql

BEGIN;

INSERT INTO research_leads (lead_key, facility_id, title, lead_type, source_url, note, created_by)
SELECT v.lead_key, f.id, v.title, v.lead_type, v.source_url, v.note, 'claude'
FROM (VALUES
 -- Step 2 source checks: open the link, confirm the quote, then mark Works or Dead end
 ('s2-11', 11, 'Real Minero: confirm production methods', 'source_check',
  'https://mezcalistas.com/brand/real-minero',
  'Draft says mazo, oak vats, clay pots, oak and mesquite pit fuel. Second source: Difford''s Guide producer page. Quotes in db/research/step2_verified_run1.json.'),
 ('s2-1', 1, 'Palenque Cortes: confirm methods (importer page)', 'source_check',
  'https://www.skurnik.com/?p=287592',
  'Draft says tahona, wood vats, copper pot still, oak, Agave angustifolia. Importer description only, so look for a producer source.'),
 ('s2-72', 72, 'Wahaka: confirm methods', 'source_check',
  'https://www.caskers.com/wahaka-mezcal-tepeztate/',
  'Oak vats supported. Page says copper AND clay stills, so still material left blank. Horse-pulled mill: do not call it tahona unless a source says so.'),
 ('s2-51', 51, 'El Buho: confirm the family on the page is this palenque', 'source_check',
  'https://mezcalistas.com/brand/el-buho-mezcal',
  'Only the copper pot still is stated. Confirm the Jimenez Mendez family named is the Santiago Matatlan palenque.'),
 ('s2-90', 90, 'Don Mateo de la Sierra: bottling-level details', 'source_check',
  'https://www.mezcalreviews.com/mezcal/don-mateo-silvestre/',
  'Oak tanks and wild Agave cupreata come from the Silvestre bottling page, not the whole vinata. Filipino-style still is not in our vocabulary.'),
 ('s2-4', 4, 'Mal de Amor: find production methods', 'source_check',
  'https://www.maldeamor.com/',
  'Official site found through Mezcalistas but not opened. Earlier claims (horno conico, stone milling, wood vats, copper) are unverified.'),
 ('s2-55', 55, 'Mezcal de Leyendas: no source found yet', 'source_check', NULL,
  'No usable page found in two research runs.'),
 ('s2-96', 96, 'Tepeztate Santa Catarina Minas: no source found yet', 'source_check', NULL,
  'Only tepeztate bottlings from other producers turned up.'),
 ('s2-7', 7, 'El Jolgorio: find a source for this palenque specifically', 'source_check', NULL,
  'The importer page describes a multi-village project, so its methods must not be attributed to this Santiago Matatlan row.'),
 -- Spirit type: needs owner knowledge or a producer source
 ('st-57', 57, 'Taberna Chacolo: what does it make?', 'spirit_type_check', NULL,
  'No outside source found. Could be raicilla or an agave distillate. Owner-confirmed answer is fine.'),
 ('st-65', 65, 'Hacienda Penuelas / Hidalgo Destilerias: what does it make?', 'spirit_type_check', NULL,
  'No outside source found. Site text says Salmiana destilado de agave; unverified.'),
 ('st-93', 93, 'Fabricas de Zempoala y Apan (collective): which producers, what spirit?', 'spirit_type_check', NULL,
  'Collective of several producers. No outside source found.'),
 ('st-63', 63, 'Vinatas de Cardonal / Villasuso: what do they make?', 'spirit_type_check', NULL,
  'Collective. No outside source found.'),
 ('st-lumbre', NULL, 'Vinata El Paisano / Lumbre: spirit type and DOM label', 'dom_check',
  'https://tequilaconnection.com/Distillery1.htm',
  'Site says DOM, but no DOM Mezcal resolution covering Jalisco was found. A Lumbre in Autlan de Navarro appears under tequila distilleries (NOM 1572). URL came from Gemini and was not opened by Claude.'),
 -- Data fixes found while checking
 ('fix-91', 91, 'La Venenosa: location looks wrong (Mazamitla vs Manzanilla de la Paz)', 'data_fix',
  'https://mezcalreviews.com/mezcal/la-venenosa-raicilla-sierra-del-tigre',
  'Source places production in Manzanilla de la Paz. It is raicilla (agave inaequidens), not mezcal.'),
 ('fix-104', 104, 'Los Magos: brand may not match this row', 'data_fix',
  'https://www.bevnet.com/spirits/2021/los-magos-sotol-launches-in-the-u-s-bringing-new-life-to-indigenous-mexican-spirit/',
  'Los Magos is sotol and tied to the Jaquez family distillery in Janos. Our row says Jimenez / Hacienda de Angeles. Not confirmed anywhere.'),
 ('fix-103', 103, 'Flor del Desierto: species conflict', 'data_fix',
  'https://www.skurnik.com/sku/sotol-desierto-flor-del-desierto/',
  'Importer names Dasylirion leiophyllum; our site says D. wheeleri. Sotol, so keep it out of mezcal methods.'),
 ('fix-102', 102, 'Sotoleria Cardenxe: spirit type unverified', 'spirit_type_check', NULL,
  'Name and municipality suggest sotol but no outside source was found.'),
 -- Duplicate checks: held out of research until confirmed
 ('dup-70', 70, 'Rey Campero (Madre del Mezcal): duplicate of 106?', 'duplicate_check', NULL,
  'Same name and municipality as kept row 106. Brand links may differ; check before merging.'),
 ('dup-58', 58, 'Rey Campero (Mexicano Oaxaqueno): duplicate of 106?', 'duplicate_check', NULL,
  'Same as above.'),
 ('dup-16', 16, 'Mal de Amor (Tobasiche): duplicate of 4?', 'duplicate_check', NULL,
  'Possible duplicate of row 4.'),
 ('dup-60', 60, 'Mezcalosfera (Coyote): duplicate of 9?', 'duplicate_check', NULL,
  'Possible duplicate of row 9.'),
 ('dup-95', 95, 'El Buho / Mezcaloteca (Sola de Vega): duplicate of 15 or 51?', 'duplicate_check', NULL,
  'Municipality matches 15 (Mezcaloteca); name matches 51 (El Buho, Matatlan).')
) AS v(lead_key, fid, title, lead_type, source_url, note)
LEFT JOIN facilities f ON f.id = v.fid
ON CONFLICT (lead_key) DO NOTHING;

-- Lumbre is matched by slug because its numeric id is not recorded here.
UPDATE research_leads SET facility_id = (SELECT id FROM facilities WHERE slug = 'vinata-lumbre-jalisco')
 WHERE lead_key = 'st-lumbre' AND facility_id IS NULL;

SELECT status, count(*) FROM research_leads GROUP BY 1 ORDER BY 1;
COMMIT;
