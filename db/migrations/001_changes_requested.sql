BEGIN;

ALTER TABLE problems DROP CONSTRAINT IF EXISTS problems_status_check;

DO $$
DECLARE
    status_length INTEGER;
BEGIN
    SELECT character_maximum_length
    INTO status_length
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'problems'
      AND column_name = 'status';

    IF status_length IS NULL OR status_length < 20 THEN
        EXECUTE 'ALTER TABLE problems ALTER COLUMN status TYPE VARCHAR(20)';
    END IF;
END;
$$;

ALTER TABLE problems
    ADD CONSTRAINT problems_status_check
    CHECK (status IN ('DRAFT', 'PENDING', 'CHANGES_REQUESTED', 'PUBLISHED', 'RETIRED'));

ALTER TABLE problems
    ADD COLUMN IF NOT EXISTS review_comment VARCHAR(500);

ALTER TABLE problems
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP;

COMMIT;
