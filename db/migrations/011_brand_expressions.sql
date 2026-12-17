-- 011: expressions (the individual bottlings of a brand) with optional bottle image.
-- Additive. A photo can exist only with a recorded permission (who allowed it and when): enforced by a CHECK, not by good intentions.
-- Rollback at the bottom.
BEGIN;
SET lock_timeout = '5s';
SET statement_timeout = '60s';

CREATE TABLE IF NOT EXISTS brand_expressions (
  id                bigserial PRIMARY KEY,
  brand_id          integer NOT NULL REFERENCES commercial_brands(id) ON DELETE CASCADE,
  name              text NOT NULL,
  species           text[],                                   -- registry style: lowercase slugs, e.g. {espadin}
  age_min           smallint CHECK (age_min IS NULL OR age_min BETWEEN 0 AND 60),
  age_max           smallint CHECK (age_max IS NULL OR age_max BETWEEN 0 AND 60),
  abv               numeric(4,1) CHECK (abv IS NULL OR abv BETWEEN 20 AND 70),
  palenque_id       integer REFERENCES facilities(id) ON DELETE SET NULL,   -- which palenque makes THIS expression (bottlers)
  source_url        text CHECK (source_url IS NULL OR source_url ~* '^https?://'),
  sort_order        integer NOT NULL DEFAULT 0,
  is_public         boolean NOT NULL DEFAULT true,
  image_file        text,                                     -- file name under the uploads folder; served only while permission is recorded
  image_alt         text,
  image_permission_by   text,                                 -- PRIVATE: who gave permission (person or company)
  image_permission_on   date,                                 -- PRIVATE: when
  image_permission_note text,                                 -- PRIVATE: where the permission is (email, message)
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT brand_expressions_age_order CHECK (age_min IS NULL OR age_max IS NULL OR age_min <= age_max),
  CONSTRAINT brand_expressions_image_needs_permission CHECK (
    image_file IS NULL OR (image_permission_by IS NOT NULL AND image_permission_on IS NOT NULL AND image_alt IS NOT NULL)
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS brand_expressions_brand_name_uq ON brand_expressions (brand_id, lower(name));
CREATE INDEX IF NOT EXISTS brand_expressions_brand_idx ON brand_expressions (brand_id, sort_order);
COMMENT ON TABLE brand_expressions IS 'Bottlings of a brand. image_* columns need a recorded permission; image_permission_* are private and never sent by public routes.';

SELECT count(*) AS expressions FROM brand_expressions;
COMMIT;

-- ROLLBACK: DROP TABLE brand_expressions;   (uploaded files stay in the uploads folder)
