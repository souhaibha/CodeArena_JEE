# CodeArena Architecture, Data Model & Submission Pipeline

This document describes the Jakarta EE backend architecture, relational/JPA data model, API/DTO contracts, bounded asynchronous submission worker, and teacher/admin problem workflow implemented for CodeArena.

---

## 1. Layered Jakarta EE 10 Architecture

CodeArena runs as a single WAR (`backend.war`) on WildFly 34 (Jakarta EE 10, JDK 21) behind an `nginx` reverse proxy serving the Angular 19 SPA on the same origin (avoiding CORS complexity).

```
Browser (Angular 19 SPA + Tailwind CSS + CodeMirror 6)
        │  same-origin HTTP (/api/* proxied by nginx)
        ▼
┌──────────────────────────────────────────────────────────┐
│ WildFly (backend.war — Jakarta EE 10)                    │
│  ├─ rest        JAX-RS resources, ExceptionMappers       │
│  ├─ auth        SessionAuthMechanism, CSRF/Origin filter │
│  ├─ dto         Java records + Bean Validation requests  │
│  ├─ service     @ApplicationScoped / @Stateless rules    │
│  ├─ repository  @Stateless DAOs with @PersistenceContext │
│  ├─ model       JPA entities & enums (Database First)    │
│  └─ startup     @Singleton @Startup recovery & seeding   │
└───────────────┬──────────────────────────┬───────────────┘
                │ JTA / JDBC               │ JudgeService
                ▼                          ▼
         PostgreSQL 16           Docker Engine (short-lived
     (java:app/jdbc/CodeArenaDS)  runner-java / runner-python)
```

### Portable Deployment Configuration
- **`WEB-INF/web.xml`**: Declares the JTA datasource `<data-source>java:app/jdbc/CodeArenaDS</data-source>` directly inside the WAR using the bundled PostgreSQL JDBC driver (`42.7.4`), so the application deploys on any clean WildFly installation without editing `standalone.xml`.
- **`WEB-INF/beans.xml`**: Enables CDI 4.0 bean discovery (`bean-discovery-mode="annotated"`).
- **`WEB-INF/jboss-web.xml`**: Fixes the context root to `/`, mapping JAX-RS `@ApplicationPath("/api")` cleanly to `/api/*`.
- **`META-INF/persistence.xml`**: Uses `transaction-type="JTA"`, `<jta-data-source>java:app/jdbc/CodeArenaDS</jta-data-source>`, and `hibernate.hbm2ddl.auto=none` following a **Database First** discipline where SQL schema scripts (`db/init.sql` and `db/migrations/*.sql`) are the single source of truth.

---

## 2. Relational Data Model & JPA Mapping

### Core Tables (`db/init.sql`)
| Table | Role | Key Constraints |
| :--- | :--- | :--- |
| `users` | Accounts (`STUDENT`, `TEACHER`, `ADMIN`) | `UNIQUE (username)`, `UNIQUE (email)`, `CHECK (role IN ...)` |
| `problems` | Problem statements, limits, lifecycle | `UNIQUE (slug)`, `CHECK (difficulty)`, `CHECK (status)`, `FK author_id` (no cascade delete) |
| `tags` / `problem_tags` | Course chapter & topic taxonomy | `UNIQUE (name)`, composite PK `(problem_id, tag_id)` |
| `test_cases` | Visible (`SAMPLE`) and hidden (`HIDDEN`) tests | `UNIQUE (problem_id, position)`, `FK problem_id` |
| `languages` | Supported execution environments (`java`, `python`) | `UNIQUE (code)`, stores Docker image, compile/run commands, `enabled` flag |
| `submissions` | Student code attempts & aggregated verdict | `CHECK (status IN ('PENDING','RUNNING','DONE'))`, `CHECK (verdict IN ('AC','WA','TLE','MLE','RE','CE','IE'))` |
| `test_results` | Per-test execution outcome for a submission | `FK submission_id`, `FK test_case_id` (blocks destructive deletion of judged problems) |
| `user_problem_progress` | First accepted solve per `(user_id, problem_id)` | Composite PK `(user_id, problem_id)` — guarantees points are awarded once |

Incremental migrations in `db/migrations/` extend this schema without rewriting `init.sql`:
- `001_changes_requested.sql`: Adds `CHANGES_REQUESTED` status and review feedback columns (`review_comment`, `reviewed_at`).
- `002_submission_timestamp.sql`: Tracks teacher submission timestamp (`submitted_at`).
- `003_classes_and_subjects.sql` & `004_class_problems.sql`: Adds `subjects`, `classes`, `class_members`, and `class_problems` for class-scoped catalog access and rankings.
- `005_user_profile.sql`: Adds user personalization fields (`avatar_url`, `bio`, `preferred_language`).
- `006_post_mvp_teacher.sql`: Adds per-problem starter code, focus/proctoring settings (`focus_threshold_seconds`, `strict_lock_mode`), submission `review_status`, and the `attempt_signals` table (14 tables total).

### Key Modeling Decisions
- **Database First + `@Stateless` DAOs**: Each repository (`ProblemRepository`, `SubmissionRepository`, `TestCaseRepository`, `TestResultRepository`, `TagRepository`) is a stateless EJB injecting `@PersistenceContext EntityManager em` with parameterized JPQL queries (`setParameter`) to prevent SQL injection.
- **No destructive cascade on submissions**: Deleting a problem that already has submissions is forbidden (`409 Conflict`); it can only be moved to `RETIRED`, preserving student history and leaderboard integrity.
- **DB-driven languages**: Adding a language (such as Python) requires only a row in `languages` and a matching Docker runner image, without hardcoding runner metadata across services.

---

## 3. DTO Contracts, Bean Validation & Hidden-Test Isolation

JPA entities are never serialized directly by JAX-RS resources. Every endpoint maps entities to immutable Java `record` DTOs:

- **Hidden test case protection**:
  - `ProblemDetailDto.fromPublic(...)` filters `testCases` strictly on `TestCase::isVisible` and exposes only `SampleTestCaseDto` items plus `totalTestsCount`. Calling `SampleTestCaseDto.fromVisible(...)` on a hidden test throws `IllegalArgumentException`.
  - `SubmissionDetailDto.from(...)` and `TestResultDto.from(...)` expose `input`, `expectedOutput`, and `actualOutput` **only when `testCase.isVisible() == true`**. For hidden tests, only `testNumber`, `visible=false`, `verdict`, and `runtimeMs` are returned (`input`, `expectedOutput`, and `actualOutput` are strictly `null`).
- **Input validation & uniform JSON errors**:
  - Request DTOs (`CodeExecutionRequest`, `ProblemUpsertRequest`, `TestCaseUpsertRequest`) declare Jakarta Bean Validation constraints (`@NotBlank`, `@NotNull`, `@Size`, `@Min`, `@Max`, `@Valid`).
  - `BeanValidationExceptionMapper` turns `ConstraintViolationException` into HTTP `400` with structured `ApiErrorDto.FieldViolationDto` items.
  - `ServiceExceptionMapper` turns domain `ServiceException` errors (`400`, `401`, `403`, `404`, `409`) into uniform JSON `ApiErrorDto` payloads.

---

## 4. Bounded Asynchronous Submission Pipeline & Crash Recovery

CodeArena separates **Run** (synchronous sample execution, nothing persisted) from **Submit** (asynchronous persisted evaluation across all tests):

1. **Atomic `PENDING` persistence (`SubmissionService.submit`)**:
   - Validates student role, source code size (`<= 64 KB`), problem visibility/published status, enabled language, and presence of test cases.
   - Persists the `Submission` in state `PENDING` and registers a JTA `Synchronization` via `TransactionSynchronizationRegistry`.
   - Calls `submissionWorker.enqueue(submissionId)` **only inside `afterCompletion(STATUS_COMMITTED)`**. If the transaction rolls back, no worker task is dispatched; if it commits, the worker is guaranteed to read the committed row.
2. **Bounded concurrency (`SubmissionWorker`)**:
   - Uses Jakarta Concurrency `ManagedExecutorService` combined with a fair `Semaphore` sized to `max(1, availableProcessors / 2)`.
   - Both `Submit` and `Run` (`executeBoundedSync`) acquire a permit from the same semaphore so concurrent Docker containers never oversubscribe CPU cores and cause false `TLE` verdicts. Permits are always released in `finally` blocks.
3. **Isolated transaction boundaries (`SubmissionTxHelper`, `REQUIRES_NEW`)**:
   - `markRunningAndLoad(id)`: Idempotently skips already-`DONE` submissions, deletes any partial `test_results` from a crashed run, transitions status to `RUNNING`, and loads `TestCaseData`.
   - Outside any database transaction, `BackendJudgeGateway` invokes `DockerJudgeService` (or `FakeJudge` when `CODEARENA_JUDGE_MODE=fake`).
   - `completeSuccess(id, result)`: Saves truncated `TestResult` rows (`<= 1000` chars) and `compileOutput` (`<= 4000` chars), marks `DONE`, and calls `rankingService.recordFirstSolve(...)` **only on `Verdict.AC`**.
   - `completeInternalError(id)`: Records `Verdict.IE` with `"Judge unavailable"` (never leaking internal stack traces).
4. **Startup recovery (`StartupBean`, `@Singleton @Startup`)**:
   - Cleans up orphaned Docker judge containers (`codearena-judge-*`).
   - Ensures Java/Python language definitions exist (and seeds demo accounts + 12 course problems only when `CODEARENA_SEED_DEMO=true`).
   - Re-enqueues any unfinished `PENDING` or `RUNNING` submissions left behind by a server restart.

---

## 5. Problem Lifecycle & Test Case Management

- **Lifecycle states**: `DRAFT` → `PENDING` → `PUBLISHED` / `CHANGES_REQUESTED` → `RETIRED`.
- **Quality gate**: Submitting for validation (`submitForValidation`) or publishing (`publishProblem`) enforces at least **1 visible sample test** and **1 hidden test**.
- **Edit safety**:
  - When a `TEACHER` edits a `PUBLISHED` problem or modifies its test cases, its status automatically transitions back to `PENDING` for admin re-validation (`ADMIN` edits keep `PUBLISHED`).
  - When updating test cases on a problem that already has submissions, `ProblemWorkflowService` preserves existing `test_cases.id` references in place rather than deleting rows referenced by `test_results`.
  - When deleting a test case (`TestCaseService.deleteTestCase`), remaining positions are cleanly re-indexed `1..N` to maintain `UNIQUE (problem_id, position)`.
- **Slug generation**: Titles are normalized to ASCII lowercase slugs (stripping accents via `Normalizer.Form.NFD`) with automatic numeric collision suffixes (`-2`, `-3`, …).

---

## 6. Packaging & Known Security Limitation

- `docker-compose.yml` provides both a lightweight local database service (`db` on `127.0.0.1:5434`) for WildFly IDE development and a `--profile fullstack` stack bundling `db`, `backend` (WildFly), `frontend` (`nginx` reverse proxy), and the Java/Python runner images.
- **Known limitation (academic scope)**: In the full-stack Compose setup, the backend container mounts `/var/run/docker.sock` to spawn sibling runner containers, which grants root-equivalent control over the host Docker daemon. In a production deployment, this responsibility should be isolated into a dedicated, least-privilege runner microservice or Firecracker/gVisor sandbox.
