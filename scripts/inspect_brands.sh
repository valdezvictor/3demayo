#!/bin/bash
# Read-only: shows the existing brand tables so the brands design extends them instead of duplicating them.
export HOME=/root
cd /opt/3demayo/web || exit 1
export DATABASE_URL=$(grep '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | tr -d "\"'")
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 <<'SQL'
\echo == columns
SELECT table_name, column_name, data_type, is_nullable, column_default
  FROM information_schema.columns WHERE table_name IN ('commercial_brands','palenque_brand_links') ORDER BY table_name, ordinal_position;
\echo == constraints
SELECT conrelid::regclass AS tbl, conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid IN ('commercial_brands'::regclass,'palenque_brand_links'::regclass);
\echo == counts
SELECT (SELECT count(*) FROM commercial_brands) AS brands, (SELECT count(*) FROM palenque_brand_links) AS links,
       (SELECT count(DISTINCT palenque_id) FROM palenque_brand_links) AS palenques_with_brands,
       (SELECT count(*) FROM facilities WHERE brand_labels IS NOT NULL AND cardinality(brand_labels) > 0) AS facilities_with_labels;
\echo == relationship types
SELECT relationship_type, count(*) FROM palenque_brand_links GROUP BY 1 ORDER BY 2 DESC;
\echo == brands linked to more than one palenque
SELECT cb.brand_name, count(*) AS palenques FROM palenque_brand_links l JOIN commercial_brands cb ON cb.id = l.brand_id GROUP BY 1 HAVING count(*) > 1 ORDER BY 2 DESC LIMIT 15;
\echo == sample brands
SELECT * FROM commercial_brands ORDER BY id LIMIT 12;
SQL
