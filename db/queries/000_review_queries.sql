-- 3deMayo: READ-ONLY review queries (safe to run any time; they change nothing)
-- Run:  psql "$DATABASE_URL" -X -f 000_review_queries.sql

\echo == 1. Duplicate name pairs: which row to keep? (most filled-in row listed first) ==
SELECT f.id, f.slug, f.name, f.municipality, f.state, f.is_verified, f.created_at::date AS created,
       (SELECT count(*) FROM json_each(row_to_json(f)) j WHERE j.value::text <> 'null') AS filled_fields
  FROM facilities f
 WHERE lower(f.name) IN (SELECT lower(name) FROM facilities GROUP BY 1 HAVING count(*) > 1)
 ORDER BY lower(f.name), filled_fields DESC, f.id;

\echo
\echo == 2. Tables that reference facilities (check before merging duplicates) ==
SELECT conrelid::regclass AS referencing_table, conname AS constraint_name
  FROM pg_constraint WHERE confrelid = 'public.facilities'::regclass;

\echo
\echo == 3. Vocabulary already in use (paste into the Gemini prompt so it matches) ==
SELECT 'crushing_method' AS field, crushing_method AS value, count(*) FROM facilities WHERE crushing_method IS NOT NULL GROUP BY 1,2
UNION ALL SELECT 'fermentation_vessel', fermentation_vessel, count(*) FROM facilities WHERE fermentation_vessel IS NOT NULL GROUP BY 1,2
UNION ALL SELECT 'distillation_vessel', distillation_vessel, count(*) FROM facilities WHERE distillation_vessel IS NOT NULL GROUP BY 1,2
UNION ALL SELECT 'distillation_apparatus', distillation_apparatus, count(*) FROM facilities WHERE distillation_apparatus IS NOT NULL GROUP BY 1,2
UNION ALL SELECT 'pit_fuel', x, count(*) FROM facilities, unnest(pit_fuel) AS x GROUP BY 1,2
 ORDER BY 1, 3 DESC;

\echo
\echo == 4. Gemini input list, priority states (no production-method data yet) ==
SELECT id, name, municipality, state FROM facilities
 WHERE crushing_method IS NULL AND state IN ('Chihuahua','Michoacán','Hidalgo','Jalisco')
 ORDER BY state, name;

\echo
\echo == 5. Gemini input list, Oaxaca (no production-method data yet) ==
SELECT id, name, municipality FROM facilities
 WHERE crushing_method IS NULL AND state = 'Oaxaca'
 ORDER BY municipality, name;
