BEGIN;

CREATE TABLE IF NOT EXISTS class_problems (
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    problem_id BIGINT NOT NULL REFERENCES problems(id),
    assigned_by BIGINT NOT NULL REFERENCES users(id),
    assigned_at TIMESTAMP NOT NULL DEFAULT now(),
    PRIMARY KEY (class_id, problem_id)
);

CREATE INDEX IF NOT EXISTS idx_class_problems_problem ON class_problems (problem_id);

COMMIT;
