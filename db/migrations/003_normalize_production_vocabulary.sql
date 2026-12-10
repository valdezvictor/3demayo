-- 003_normalize_production_vocabulary.sql
-- Cleans production-method values so the site stops showing "{tahona}" and the same thing
-- is spelled one way. Based on the vocabulary query run 2026-12-09 (000_review_queries.sql #3).
--   * strips literal braces stored in text columns: {tahona} -> tahona
--   * lower-cases crushing_method and pit_fuel (Tahona -> tahona, Mezquite -> mezquite)
--   * alembique -> alambique; clay-pot -> olla-de-barro; 'Olla de barro' (vessel) -> barro
--   * free-text values (e.g. 'Destilación en dos pasos', 'Tinas de madera de roble (5–7 días)',
--     'other') are left exactly as they are; they need a human decision, not a rule.
-- Original values are saved first in facilities_vocab_backup_20261210 (created once; re-runs
-- never overwrite it). Idempotent: running again changes nothing.
--
-- ROLLBACK:
--   UPDATE facilities f SET crushing_method=b.crushing_method, fermentation_vessel=b.fermentation_vessel,
--          distillation_vessel=b.distillation_vessel, distillation_apparatus=b.distillation_apparatus,
--          pit_fuel=b.pit_fuel
--     FROM facilities_vocab_backup_20261210 b WHERE b.id = f.id;

\set ON_ERROR_STOP on
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS facilities_vocab_backup_20261210 AS
  SELECT id, crushing_method, fermentation_vessel, distillation_vessel, distillation_apparatus, pit_fuel
    FROM facilities;

-- crushing_method: strip braces, lower-case
UPDATE facilities
   SET crushing_method = lower(btrim(regexp_replace(crushing_method, '^\{(.*)\}$', '\1')))
 WHERE crushing_method IS NOT NULL
   AND crushing_method IS DISTINCT FROM lower(btrim(regexp_replace(crushing_method, '^\{(.*)\}$', '\1')));

-- fermentation_vessel: strip braces only (free text is left alone)
UPDATE facilities
   SET fermentation_vessel = btrim(regexp_replace(fermentation_vessel, '^\{(.*)\}$', '\1'))
 WHERE fermentation_vessel IS NOT NULL
   AND fermentation_vessel IS DISTINCT FROM btrim(regexp_replace(fermentation_vessel, '^\{(.*)\}$', '\1'));

-- distillation_vessel: strip braces; 'Olla de barro' -> barro
WITH n AS (
  SELECT id, btrim(regexp_replace(distillation_vessel, '^\{(.*)\}$', '\1')) AS v
    FROM facilities WHERE distillation_vessel IS NOT NULL)
UPDATE facilities f
   SET distillation_vessel = CASE WHEN lower(n.v) = 'olla de barro' THEN 'barro' ELSE n.v END
  FROM n
 WHERE f.id = n.id
   AND f.distillation_vessel IS DISTINCT FROM CASE WHEN lower(n.v) = 'olla de barro' THEN 'barro' ELSE n.v END;

-- distillation_apparatus: strip braces; alembique -> alambique; clay-pot -> olla-de-barro
WITH n AS (
  SELECT id, btrim(regexp_replace(distillation_apparatus, '^\{(.*)\}$', '\1')) AS a
    FROM facilities WHERE distillation_apparatus IS NOT NULL)
UPDATE facilities f
   SET distillation_apparatus = CASE n.a WHEN 'alembique' THEN 'alambique'
                                         WHEN 'clay-pot'  THEN 'olla-de-barro' ELSE n.a END
  FROM n
 WHERE f.id = n.id
   AND f.distillation_apparatus IS DISTINCT FROM CASE n.a WHEN 'alembique' THEN 'alambique'
                                                          WHEN 'clay-pot'  THEN 'olla-de-barro' ELSE n.a END;

-- pit_fuel (text[]): lower-case each element
UPDATE facilities
   SET pit_fuel = (SELECT array_agg(lower(x) ORDER BY ord) FROM unnest(pit_fuel) WITH ORDINALITY AS t(x, ord))
 WHERE pit_fuel IS NOT NULL
   AND pit_fuel IS DISTINCT FROM (SELECT array_agg(lower(x) ORDER BY ord) FROM unnest(pit_fuel) WITH ORDINALITY AS t(x, ord));

-- Verify before commit: brace-wrapped values left (expect 0) and the vocabulary now in use.
SELECT count(*) AS braces_left FROM facilities
 WHERE crushing_method ~ '[{}]' OR fermentation_vessel ~ '[{}]'
    OR distillation_vessel ~ '[{}]' OR distillation_apparatus ~ '[{}]';
SELECT 'crushing_method' AS field, crushing_method AS value, count(*) FROM facilities WHERE crushing_method IS NOT NULL GROUP BY 2
UNION ALL SELECT 'fermentation_vessel', fermentation_vessel, count(*) FROM facilities WHERE fermentation_vessel IS NOT NULL GROUP BY 2
UNION ALL SELECT 'distillation_vessel', distillation_vessel, count(*) FROM facilities WHERE distillation_vessel IS NOT NULL GROUP BY 2
UNION ALL SELECT 'distillation_apparatus', distillation_apparatus, count(*) FROM facilities WHERE distillation_apparatus IS NOT NULL GROUP BY 2
UNION ALL SELECT 'pit_fuel', x, count(*) FROM facilities, unnest(pit_fuel) x GROUP BY 2
ORDER BY 1, 3 DESC;

COMMIT;
