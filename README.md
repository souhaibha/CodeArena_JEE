# CodeArena_JEE

CodeArena is a teacher-curated academic online programming judge built with **Jakarta EE 10 (WildFly)**, **PostgreSQL 16**, **Docker** (isolated execution sandboxes & deployment), and **Angular 19 + Tailwind CSS**.

---

## Architecture Overview

- **`judge/`** — Standalone Java 21 execution engine (`JudgeService`, `DockerJudgeService`, `OutputComparator`, `VerdictMapper`) that runs submitted code inside hardened, short-lived Docker containers (`--network none`, `--read-only`, `--memory`, `--pids-limit 64`, `--cap-drop ALL`, non-root user `1000:1000`).
- **`backend/`** — Jakarta EE 10 WAR on WildFly 34:
  - `model/` & `repository/`: 14-table PostgreSQL schema (`db/init.sql` + `db/migrations/001..006`), JPA/Hibernate entities, and `@Stateless` repositories.
  - `service/` & `rest/`: Problem catalog (filters, search, pagination, strict DTO-layer hidden test filtering), async bounded `SubmissionWorker` (`ManagedExecutorService`), sample `Run` endpoint, submission history, class management & rankings, teacher problem authoring (including Docker expected-output computation, course-source PDF drafting & chapter progress matrix), academic integrity signals, and admin validation gate.
  - `startup/`: `StartupBean` & `SeedProblems` (seeds Java & Python runner languages; seeds demo accounts and 12 course-aligned problems only when `CODEARENA_SEED_DEMO=true`, cleans up orphan judge containers, and resumes unfinished `PENDING`/`RUNNING` submissions).
- **`frontend/`** — Angular 19 standalone SPA with Tailwind CSS Light/Dark editorial theme, `proxy.conf.json` for zero-CORS development, role guards, problem catalog, split-pane problem detail + `<app-code-editor>`, submission history, student profile & activity heatmap, teacher authoring studio, and admin validation workspace.

---

## 1. Local Development Setup (Recommended while coding)

In development, PostgreSQL and the runner images run in Docker while WildFly and Angular run directly on the developer machine (avoiding port collisions and enabling instant hot-reload in IntelliJ).

### Step 1 — Start PostgreSQL & Build Runner Images
```bash
# Start PostgreSQL (exposed locally on 127.0.0.1:5434 -> container 5432)
docker compose up -d db

# Build the isolated Java 21 and Python 3 runner images
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
```

### Step 2 — Build & Run Backend on WildFly
```bash
# Compile and install judge.jar + backend.war
mvn -DskipTests install
```
Deploy `backend/target/backend.war` (or `backend:war exploded` in IntelliJ IDEA) to WildFly (`http://localhost:8080`) with context root `/`.
- The PostgreSQL datasource (`java:app/jdbc/CodeArenaDS`) and driver are bundled portably inside `backend/src/main/webapp/WEB-INF/web.xml` and `backend/pom.xml` — **no manual `standalone.xml` edit is required**.
- Health check: `GET http://localhost:8080/api/hello` → `{"status":"UP","tablesInDb":14,"message":"Hello from CodeArena!"}`
- *(Optional)* To test without Docker runner images, set environment variable `CODEARENA_JUDGE_MODE=fake` (always returns `AC`).

### Step 3 — Start Angular Frontend
```bash
cd frontend
npm install
npm start
```
Open **`http://localhost:4200`** (`/api` is automatically proxied to `http://127.0.0.1:8080`).

---

## 2. Full-Stack Docker Compose Deployment

To package and launch the entire stack (`db` + `runner-java` + `runner-python` + `app` WildFly + `web` nginx/Angular) in one command:

```bash
docker compose --profile fullstack up --build -d
```

Then open **`http://localhost:8088`** in your browser.
*(Known limitation: `app` mounts `/var/run/docker.sock` to spawn sibling runner containers. In a production multi-tenant deployment, isolate container spawning behind a dedicated least-privilege runner daemon).*

### Existing database migration

Before deploying this version to an existing database, apply all incremental migrations once:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
  -f db/migrations/001_changes_requested.sql \
  -f db/migrations/002_submission_timestamp.sql \
  -f db/migrations/003_classes_and_subjects.sql \
  -f db/migrations/004_class_problems.sql \
  -f db/migrations/005_user_profile.sql \
  -f db/migrations/006_post_mvp_teacher.sql
```

For the local Compose database, run this from the repository root:

```bash
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/001_changes_requested.sql
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/002_submission_timestamp.sql
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/003_classes_and_subjects.sql
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/004_class_problems.sql
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/005_user_profile.sql
docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < db/migrations/006_post_mvp_teacher.sql
```

All migrations are safe to rerun.

---

## 3. Seeded Accounts & Demo Walkthrough Script

`StartupBean` seeds the demo accounts and **12 course-aligned problems** (5 Easy, 5 Medium, 2 Hard), plus 3 subjects, 2 teachers, 3 classes, and 12 students (with one student enrolled in two classes), only when `CODEARENA_SEED_DEMO=true`. It adds a few first-solve progress rows so the class rankings have entries. The fullstack Compose profile enables this flag; it defaults to `false` in other environments.

| Role | Username | Email | Default Password |
|------|----------|-------|------------------|
| Student (`STUDENT`) | `student` | `student@codearena.edu` | `student123` |
| Teacher (`TEACHER`) | `teacher` | `teacher@codearena.edu` | `teacher123` |
| Admin (`ADMIN`) | `admin` | `admin@codearena.edu` | `admin123` |

### 5-Minute Defense Demo Script
1. **Student Flow (`Student`)**:
   - Open `/problems`, filter by `EASY` or chapter `Chapitre 1 : Entrées-Sorties`, and select **"Somme de deux entiers"**.
   - Inspect visible sample tests (`3 5` → `8`, `-10 4` → `-6`); notice hidden tests are never returned by `GET /api/problems/1`.
   - Enter a Java solution reading two `long` integers (`System.out.println(sc.nextLong() + sc.nextLong());`) and click **▶ Run (Exemples)** (executes visible tests only, nothing stored).
   - Click **Soumettre**: observe immediate `PENDING` → `RUNNING` → `DONE` (`AC · Accepted`, `4/4` tests passed) via 1s polling, then check `/submissions` history.
2. **Teacher Workflow (`Teacher`)**:
   - Switch to `Teacher`, open the **Dashboard** (`/dashboard`), open one of your classes, and review its Overview, Students, Problems, Ranking, and Activity tabs.
   - Change the class id in the URL to a class owned by the other teacher; the page should show **403 Forbidden**.
   - Open **My problems** (`/creator/problems`), assign a published problem to a class, or create one at `/creator/problems/new` and submit it for review.
   - Use **Preview** on a published problem to run sample tests; persisted submissions are disabled in preview mode.
3. **Admin Quality Gate (`Admin`)**:
   - Switch to `Admin` and open the **Dashboard** (`/dashboard`), then use its review queue link.
   - Inspect the `PENDING` problem (including its hidden test cases) and click **✓ Publier** (`PENDING` → `PUBLISHED`).
   - Return to `/problems` as `Student` to see the newly published problem live in the catalog.

---

## 4. Judge Standalone Verification (`judge/` module)

```bash
bash docker/spike-java.sh
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
mvn -f judge/pom.xml test
```
