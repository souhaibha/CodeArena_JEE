CREATE TABLE users (
                       id                 BIGSERIAL PRIMARY KEY,
                       username           VARCHAR(50)  NOT NULL UNIQUE,
                       email              VARCHAR(120) NOT NULL UNIQUE,
                       password_hash      VARCHAR(255) NOT NULL,
                       role               VARCHAR(10)  NOT NULL DEFAULT 'STUDENT'
                           CHECK (role IN ('STUDENT','TEACHER','ADMIN')),
                       active             BOOLEAN      NOT NULL DEFAULT TRUE,
                       created_at         TIMESTAMP    NOT NULL DEFAULT now(),
                       total_xp           INTEGER      NOT NULL DEFAULT 0,
                       level              INTEGER      NOT NULL DEFAULT 1,
                       avatar_url         TEXT,
                       bio                VARCHAR(200),
                       preferred_language VARCHAR(20)  NOT NULL DEFAULT 'java'
                           CHECK (preferred_language IN ('java','python'))
);

CREATE TABLE problems (
                          id                    BIGSERIAL PRIMARY KEY,
                          title                 VARCHAR(150) NOT NULL,
                          slug                  VARCHAR(160) NOT NULL UNIQUE,
                          statement             TEXT NOT NULL,
                          difficulty            VARCHAR(6) NOT NULL CHECK (difficulty IN ('EASY','MEDIUM','HARD')),
                          status                VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
                          CONSTRAINT problems_status_check
                              CHECK (status IN ('DRAFT','PENDING','CHANGES_REQUESTED','PUBLISHED','RETIRED')),
                          time_limit_ms         INTEGER NOT NULL DEFAULT 2000 CHECK (time_limit_ms > 0),
                          memory_limit_mb       INTEGER NOT NULL DEFAULT 256 CHECK (memory_limit_mb > 0),
                          points                SMALLINT NOT NULL CHECK (points BETWEEN 1 AND 3),
                          author_id             BIGINT NOT NULL REFERENCES users(id),
                          created_at            TIMESTAMP NOT NULL DEFAULT now(),
                          published_at          TIMESTAMP,
                          review_comment        VARCHAR(500),
                          reviewed_at           TIMESTAMP,
                          submitted_at          TIMESTAMP,
                          base_xp               INTEGER,
                          optimal_runtime_ms    INTEGER,
                          acceptable_runtime_ms INTEGER,
                          countdown_seconds     INTEGER,
                          starter_code          TEXT,
                          focus_threshold_seconds INTEGER NOT NULL DEFAULT 60,
                          strict_lock_mode      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE tags (
                      id   BIGSERIAL PRIMARY KEY,
                      name VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE problem_tags (
                              problem_id BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
                              tag_id     BIGINT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
                              PRIMARY KEY (problem_id, tag_id)
);

CREATE TABLE test_cases (
                            id              BIGSERIAL PRIMARY KEY,
                            problem_id      BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
                            position        INTEGER NOT NULL,
                            input           TEXT NOT NULL,
                            expected_output TEXT NOT NULL,
                            visible         BOOLEAN NOT NULL DEFAULT FALSE,
                            category        VARCHAR(12) NOT NULL DEFAULT 'HIDDEN'
                                CHECK (category IN ('SAMPLE','EDGE','HIDDEN','PERFORMANCE')),
                            UNIQUE (problem_id, position)
);

CREATE TABLE languages (
                           id           BIGSERIAL PRIMARY KEY,
                           code         VARCHAR(20)  NOT NULL UNIQUE,
                           name         VARCHAR(40)  NOT NULL,
                           docker_image VARCHAR(100) NOT NULL,
                           file_name    VARCHAR(40)  NOT NULL,
                           compile_cmd  VARCHAR(255),
                           run_cmd      VARCHAR(255) NOT NULL,
                           enabled      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE submissions (
                             id             BIGSERIAL PRIMARY KEY,
                             user_id        BIGINT NOT NULL REFERENCES users(id),
                             problem_id     BIGINT NOT NULL REFERENCES problems(id),
                             language_id    BIGINT NOT NULL REFERENCES languages(id),
                             source_code    TEXT NOT NULL,
                             status         VARCHAR(8) NOT NULL DEFAULT 'PENDING'
                                 CHECK (status IN ('PENDING','RUNNING','DONE')),
                             verdict        VARCHAR(4) CHECK (verdict IN ('AC','WA','TLE','CE','RE','MLE','IE')),
                             passed_count   INTEGER NOT NULL DEFAULT 0,
                             total_count    INTEGER NOT NULL DEFAULT 0,
                             runtime_ms     INTEGER,
                             memory_kb      INTEGER,
                             compile_output TEXT,
                             created_at     TIMESTAMP NOT NULL DEFAULT now(),
                             finished_at    TIMESTAMP,
                             practice       BOOLEAN NOT NULL DEFAULT FALSE,
                             tier           VARCHAR(8) CHECK (tier IN ('OPTIMAL','GOOD','SLOW')),
                             xp_awarded     INTEGER NOT NULL DEFAULT 0,
                             review_status  VARCHAR(11) NOT NULL DEFAULT 'CLEAN'
                                 CHECK (review_status IN ('CLEAN','FLAGGED','CLEARED','INVALIDATED'))
);

CREATE TABLE test_results (
                              id             BIGSERIAL PRIMARY KEY,
                              submission_id  BIGINT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
                              test_case_id   BIGINT NOT NULL REFERENCES test_cases(id),
                              verdict        VARCHAR(4) NOT NULL CHECK (verdict IN ('AC','WA','TLE','RE','MLE')),
                              runtime_ms     INTEGER,
                              memory_kb      INTEGER,
                              output_excerpt VARCHAR(1000)
);

CREATE TABLE user_problem_progress (
                                       user_id        BIGINT NOT NULL REFERENCES users(id),
                                       problem_id     BIGINT NOT NULL REFERENCES problems(id),
                                       status         VARCHAR(12) NOT NULL DEFAULT 'NOT_STARTED'
                                           CHECK (status IN ('NOT_STARTED','IN_PROGRESS','SOLVED','EXPIRED')),
                                       started_at     TIMESTAMP,
                                       deadline_at    TIMESTAMP,
                                       solved_at      TIMESTAMP,
                                       best_tier      VARCHAR(8),
                                       xp_earned      INTEGER NOT NULL DEFAULT 0,
                                       wrong_attempts INTEGER NOT NULL DEFAULT 0,
                                       PRIMARY KEY (user_id, problem_id)
);

CREATE INDEX idx_submissions_user    ON submissions (user_id, created_at DESC);
CREATE INDEX idx_submissions_problem ON submissions (problem_id);
CREATE INDEX idx_submissions_open    ON submissions (status) WHERE status <> 'DONE';
CREATE INDEX idx_problems_catalog    ON problems (status, difficulty);

CREATE TABLE subjects (
                          id   BIGSERIAL PRIMARY KEY,
                          name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE classes (
                         id         BIGSERIAL PRIMARY KEY,
                         name       VARCHAR(100) NOT NULL,
                         subject_id BIGINT NOT NULL REFERENCES subjects(id),
                         teacher_id BIGINT NOT NULL REFERENCES users(id),
                         join_code  VARCHAR(12) NOT NULL UNIQUE,
                         archived   BOOLEAN NOT NULL DEFAULT FALSE,
                         created_at TIMESTAMP NOT NULL DEFAULT now(),
                         UNIQUE (teacher_id, name)
);

CREATE TABLE class_members (
                               class_id   BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
                               student_id BIGINT NOT NULL REFERENCES users(id),
                               joined_at  TIMESTAMP NOT NULL DEFAULT now(),
                               PRIMARY KEY (class_id, student_id)
);

CREATE INDEX idx_classes_teacher       ON classes (teacher_id);
CREATE INDEX idx_class_members_student ON class_members (student_id);

CREATE TABLE IF NOT EXISTS class_problems (
    class_id BIGINT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    problem_id BIGINT NOT NULL REFERENCES problems(id),
    assigned_by BIGINT NOT NULL REFERENCES users(id),
    assigned_at TIMESTAMP NOT NULL DEFAULT now(),
    PRIMARY KEY (class_id, problem_id)
);

CREATE INDEX IF NOT EXISTS idx_class_problems_problem ON class_problems (problem_id);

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
