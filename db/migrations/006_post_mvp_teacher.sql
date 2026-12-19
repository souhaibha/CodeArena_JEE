ALTER TABLE problems ADD COLUMN IF NOT EXISTS starter_code TEXT;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS focus_threshold_seconds INTEGER NOT NULL DEFAULT 60;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS strict_lock_mode BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE submissions ADD COLUMN IF NOT EXISTS review_status VARCHAR(11) NOT NULL DEFAULT 'CLEAN';
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'submissions_review_status_check') THEN
        ALTER TABLE submissions
            ADD CONSTRAINT submissions_review_status_check
            CHECK (review_status IN ('CLEAN','FLAGGED','CLEARED','INVALIDATED'));
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS attempt_signals (
    user_id       BIGINT    NOT NULL REFERENCES users(id),
    problem_id    BIGINT    NOT NULL REFERENCES problems(id),
    away_ms       INTEGER   NOT NULL DEFAULT 0,
    away_count    INTEGER   NOT NULL DEFAULT 0,
    pasted_chars  INTEGER   NOT NULL DEFAULT 0,
    typed_chars   INTEGER   NOT NULL DEFAULT 0,
    locked        BOOLEAN   NOT NULL DEFAULT FALSE,
    updated_at    TIMESTAMP NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, problem_id)
);
