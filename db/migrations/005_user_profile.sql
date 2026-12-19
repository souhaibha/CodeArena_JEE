ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(200);
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(20) NOT NULL DEFAULT 'java';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'users_preferred_language_check'
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT users_preferred_language_check
            CHECK (preferred_language IN ('java', 'python'));
    END IF;
END $$;
