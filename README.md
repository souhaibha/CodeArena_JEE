<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg">
  <img alt="CodeArena — Plateforme académique d'exercices de programmation et juge Docker isolé" src="docs/assets/banner-light.svg" width="100%">
</picture>

<br/><br/>

[![Java](https://img.shields.io/badge/Java-21-0A0A0A?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Jakarta EE](https://img.shields.io/badge/Jakarta%20EE-10%20·%20WildFly%2034-18181B?style=for-the-badge)](https://wildfly.org/)
[![Angular](https://img.shields.io/badge/Angular-19-27272A?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-3F3F46?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Sandboxed%20Judge-10B981?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Tests](https://img.shields.io/badge/Tests-153%20Passing-059669?style=for-the-badge)](#tests)

<p>
  <a href="#présentation"><strong>Présentation</strong></a> &nbsp;·&nbsp;
  <a href="#aperçu-de-linterface"><strong>Aperçu</strong></a> &nbsp;·&nbsp;
  <a href="#architecture--juge-docker"><strong>Architecture</strong></a> &nbsp;·&nbsp;
  <a href="#comptes-de-test"><strong>Comptes</strong></a> &nbsp;·&nbsp;
  <a href="#démarrage-rapide"><strong>Démarrage rapide</strong></a> &nbsp;·&nbsp;
  <a href="#base-de-données"><strong>Base de données</strong></a> &nbsp;·&nbsp;
  <a href="#sécurité"><strong>Sécurité</strong></a> &nbsp;·&nbsp;
  <a href="#tests"><strong>Tests</strong></a>
</p>

<br/>

<table>
  <tr>
    <td align="center" width="20%"><strong>3 Portails</strong><br/><sub>Student · Teacher · Admin</sub></td>
    <td align="center" width="20%"><strong>2 Runtimes Isolés</strong><br/><sub>Java 21 &amp; Python 3</sub></td>
    <td align="center" width="20%"><strong>14 Tables SQL</strong><br/><sub>PostgreSQL Database-First</sub></td>
    <td align="center" width="20%"><strong>22 API REST</strong><br/><sub>Jakarta EE 10 · JAX-RS</sub></td>
    <td align="center" width="20%"><strong>153 Tests</strong><br/><sub>Docker Judge + JUnit 5</sub></td>
  </tr>
</table>

</div>

---

## Présentation

**CodeArena** est une plateforme académique complète d'entraînement et d'évaluation automatique en programmation (**Java 21** et **Python 3**). Elle combine la rigueur d'un juge en ligne isolé par **Docker** avec un environnement pédagogique complet : gestion de classes, studio enseignant d'exercices, file de validation administrateur, classement pondéré en temps réel et tableau d'activité façon GitHub.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/arenabot-tour-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/arenabot-tour-light.svg">
  <img alt="ArenaBot — Parcours guidé étudiant en 5 étapes animées" src="docs/assets/arenabot-tour-light.svg" width="100%">
</picture>

<br/><br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/verdicts-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/verdicts-light.svg">
  <img alt="Verdicts Docker Sandbox et barème pondéré" src="docs/assets/verdicts-light.svg" width="100%">
</picture>

<br/>

### Fonctionnalités par rôle

<table>
  <thead>
    <tr>
      <th width="33%" align="left">Étudiant (<code>STUDENT</code>)</th>
      <th width="33%" align="left">Enseignant (<code>TEACHER</code>)</th>
      <th width="34%" align="left">Administrateur (<code>ADMIN</code>)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top">
        • Guide interactif <strong>ArenaBot</strong> &amp; palette <code>Ctrl+K</code><br/>
        • Inscription aux classes par code unique<br/>
        • Catalogue filtrable (classe, chapitre, difficulté, <code>Solved</code> / <code>Attempted</code> / <code>Untouched</code>)<br/>
        • Éditeur <strong>CodeMirror 6</strong> split-pane redimensionnable avec sauvegarde auto des brouillons<br/>
        • <strong>Run Samples</strong> rapide &amp; <strong>Submit</strong> asynchrone Docker (tests publics + cachés masqués)<br/>
        • Classement pondéré par classe &amp; historique détaillé<br/>
        • Profil personnalisable (avatar, pseudo, bio) + <strong>heatmap GitHub</strong> &amp; séries (streaks)
      </td>
      <td valign="top">
        • Tableau de bord analytique (KPIs, anneau d'état, taux d'acceptation 7j)<br/>
        • Création &amp; gestion de classes (code régénérable, ajout/retrait en lot, soumissions filtrables)<br/>
        • Studio d'exercices au choix : <strong>Éditeur manuel</strong> ou <strong>Course Studio</strong> (extraction PDF/texte)<br/>
        • Cycle complet <code>DRAFT</code> → <code>PENDING</code> → <code>PUBLISHED</code> / <code>CHANGES_REQUESTED</code><br/>
        • Calcul automatique des sorties attendues via solution de référence dans Docker<br/>
        • Mode prévisualisation, matrice de progression par chapitre (+ export <strong>CSV</strong>) &amp; revue des alertes d'intégrité
      </td>
      <td valign="top">
        • Tableau de bord global (répartition des rôles, verdicts 24h, inscriptions récentes)<br/>
        • File de validation qualité (<code>PENDING</code> → publication ou demande de révision commentée)<br/>
        • Supervision globale de toutes les matières et classes<br/>
        • Réassignation d'enseignant &amp; recherche globale d'étudiants<br/>
        • Annuaire utilisateurs avec changement de rôle instantané<br/>
        • Bannissement immédiat avec révocation de session en temps réel (<code>403 ACCOUNT_BANNED</code>)
      </td>
    </tr>
  </tbody>
</table>

---

## Aperçu de l'interface

<div align="center">
  <img src="docs/assets/preview-workspace.png" alt="Espace Étudiant — CodeMirror 6 Java 21 & Juge Docker Accepted" width="100%" />
  <p><em><strong>Espace de résolution étudiant</strong> — Énoncé Markdown redimensionnable, éditeur CodeMirror 6 (Java 21 / Python 3) et verdict instantané du juge Docker isolé.</em></p>
</div>

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/preview-dark.png" alt="Mode Sombre & Ambiance hivernale" width="100%" />
      <br/><sub><strong>Mode Sombre &amp; Ambiance saisonnière</strong> — Interface éditoriale monochrome avec neige hivernale automatique</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/preview-profile.png" alt="Profil Étudiant & Heatmap GitHub" width="100%" />
      <br/><sub><strong>Profil &amp; Activité GitHub</strong> — Calendrier de contributions, séries (streaks) et personnalisation</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/preview-teacher.png" alt="Tableau de bord Enseignant" width="100%" />
      <br/><sub><strong>Portail Enseignant</strong> — Tableau de bord, gestion de classes, studio d'exercices &amp; progression</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/assets/preview-admin.png" alt="Tableau de bord Administrateur" width="100%" />
      <br/><sub><strong>Portail Administrateur</strong> — Gouvernance globale, graphiques interactifs &amp; file de validation</sub>
    </td>
  </tr>
</table>

---

## Architecture & Juge Docker

L'application repose sur une architecture **Jakarta EE 10** en couches déployée sous forme d'archive WAR unique (`backend.war`) sur **WildFly 34**, derrière un reverse proxy **Nginx** qui sert également la SPA **Angular 19** sur la même origine (éliminant toute exposition CORS).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/pipeline-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/pipeline-light.svg">
  <img alt="Pipeline d'exécution asynchrone Jakarta EE 10 et juge Docker isolé" src="docs/assets/pipeline-light.svg" width="100%">
</picture>

<br/><br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/terminal-judge-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/terminal-judge-light.svg">
  <img alt="Simulation animée d'exécution Java 21 dans le juge Docker CodeArena" src="docs/assets/terminal-judge-light.svg" width="100%">
</picture>

<br/>

<details>
<summary><strong>Points clés de l'API REST (22 ressources JAX-RS)</strong></summary>

| Méthode | Endpoint | Rôles | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` · `/register` · `/logout` | Public / Auth | Authentification par session `HttpOnly`, rotation d'ID & CSRF |
| `GET` | `/api/problems` · `/api/problems/{id}` | `STUDENT` | Catalogue filtré par classe/chapitre + énoncé & exemples publics |
| `POST` | `/api/problems/{id}/run` | `STUDENT` | Exécution synchrone rapide dans Docker sur les tests publics |
| `POST` | `/api/problems/{id}/submissions` | `STUDENT` | Soumission asynchrone sur tests publics + cachés (masqués côté DTO) |
| `GET` | `/api/ranking?classId={id}` | `STUDENT` · `TEACHER` | Classement pondéré temps réel (`Easy 1 · Med 2 · Hard 3`) |
| `GET` / `PUT` | `/api/me/profile` · `/api/me/profile/activity` | `STUDENT` · `TEACHER` | Personnalisation (pseudo, avatar, bio) & heatmap GitHub |
| `GET` / `POST` | `/api/creator/problems` · `/compute-outputs` | `TEACHER` · `ADMIN` | Studio d'exercices, génération de sorties Docker & cycle `DRAFT → PENDING` |
| `GET` | `/api/creator/progress` | `TEACHER` · `ADMIN` | Matrice de maîtrise par chapitre et étudiant (+ export CSV) |
| `POST` | `/api/admin/problems/{id}/publish` · `/reject` | `ADMIN` | File de validation pédagogique avec motif de révision |
| `POST` | `/api/admin/users/{id}/ban` · `/role` | `ADMIN` | Révocation immédiate de session & gouvernance des rôles |

</details>

<br/>

<details>
<summary><strong>Voir le diagramme Mermaid &amp; l'arborescence complète du dépôt</strong></summary>

```mermaid
flowchart LR
    Browser["Navigateur\nAngular 19 · Tailwind CSS · CodeMirror 6"]
    Nginx["Nginx Reverse Proxy\n(port 8088 · même origine)"]
    WildFly["WildFly 34 — Jakarta EE 10\nJAX-RS · CDI · EJB · JPA · Jakarta Security"]
    DB[("PostgreSQL 16\n14 tables · JTA / JDBC")]
    Judge["Moteur de Jugement Docker\nrunner-java (JDK 21) · runner-python (3.13)"]

    Browser -->|HTTP / SPA + /api/*| Nginx
    Nginx -->|Static build| Browser
    Nginx -->|Proxy /api/*| WildFly
    WildFly -->|CodeArenaDS · JTA| DB
    WildFly -->|Conteneurs éphémères isolés| Judge
```

```text
CodeArena_JEE/
├── backend/                     # Application Jakarta EE 10 (WAR WildFly 34)
│   └── src/main/java/com/codearena/
│       ├── auth/                # Authentification session, PBKDF2, CSRF, RateLimiter, DenyByDefault
│       ├── dto/                 # Java Records & validation Bean Validation
│       ├── model/               # Entités JPA (Database-First)
│       ├── repository/          # DAOs @Stateless (@PersistenceContext / JDBC paramétré)
│       ├── rest/                # 22 ressources JAX-RS + ExceptionMappers JSON uniformes
│       ├── service/             # Règles métier, SubmissionWorker borné, Ranking, Integrity
│       └── startup/             # StartupBean (@Singleton @Startup) & reprise après redémarrage
├── judge/                       # Module autonome d'exécution Docker (Java 21 & Python 3)
├── frontend/                    # SPA Angular 19 standalone + Tailwind CSS + CodeMirror 6
├── db/
│   ├── init.sql                 # Schéma complet PostgreSQL (14 tables)
│   └── migrations/              # Migrations incrémentales idempotentes (001 à 006)
├── docker/                      # Dockerfiles (backend, frontend, runner-java, runner-python)
├── docs/                        # Documentation technique & assets visuels
├── docker-compose.yml           # Orchestration complète (db, runners, app, web)
└── pom.xml                      # Build Maven multi-modules (judge + backend)
```

</details>

---

## Comptes de test

> [!TIP]
> Avec `CODEARENA_SEED_DEMO=true` (activé par défaut dans `docker-compose.yml`), `StartupBean` initialise automatiquement **3 matières**, **3 classes**, **12 exercices corrigés** (5 Easy, 5 Medium, 2 Hard) et les **15 comptes de démonstration** dès le premier démarrage.

| Rôle | Login (Email) | Mot de passe | Espace ouvert |
| :--- | :--- | :--- | :--- |
| **Administrateur (`ADMIN`)** | `ENSIASD@admin.com` | `ENSIASD2026` | Dashboard global, file de validation, classes & annuaire |
| **Enseignant (`TEACHER`)** | `ENSIASD@TEACHER.com` | `ENSIASD2026` | Dashboard prof, classes, studio d'exercices & progression |
| **Étudiant (`STUDENT`)** | `ENSIASD@STUDENT.com` | `ENSIASD2026` | Catalogue, éditeur Java/Python, classement, classes & profil |

> La connexion est insensible à la casse sur l'email comme sur le nom d'utilisateur (`LOWER(email) = LOWER(?)`). Des comptes additionnels (`student2` à `student12` et `teacher2`, mot de passe `ENSIASD2026`) alimentent les classements et démontrent l'isolation entre enseignants.

---

## Démarrage rapide

### Option A — Stack complète en une commande (Docker Compose)

Prérequis : **Docker Desktop** (ou Docker Engine + Compose v2).

```bash
git clone https://github.com/souhaibha/CodeArena_JEE.git
cd CodeArena_JEE
docker compose --profile fullstack up --build -d
```

- **Interface web** : `http://localhost:8088`
- **Health check API** : `http://localhost:8088/api/hello` → `{"status":"UP","tablesInDb":14,"message":"Hello from CodeArena!"}`
- **Arrêt propre** : `docker compose --profile fullstack down`

> [!NOTE]
> En mode local Docker Compose, le conteneur `app` monte `/var/run/docker.sock` pour lancer des conteneurs éphémères `runner-java` et `runner-python`. Dans un hébergement cloud sans socket Docker, l'exécution de code doit être déléguée à un worker isolé dédié ou à un moteur sandboxé côté conteneur.

### Option B — Développement local (WildFly + Angular hot-reload)

<details>
<summary><strong>Afficher les commandes de développement local</strong></summary>

```bash
# 1. Démarrer PostgreSQL et construire les images runners
docker compose up -d db
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python

# 2. Compiler le backend (CodeArenaDS + pilote PostgreSQL 42.7.4 embarqués dans web.xml)
mvn -DskipTests install

# 3. Lancer le frontend Angular sur http://localhost:4200
cd frontend && npm install && npm start
```

</details>

---

## Base de données

Le schéma PostgreSQL 16 suit une approche **Database-First** (`hibernate.hbm2ddl.auto=none`) définie dans [`db/init.sql`](db/init.sql) et étendue de manière idempotente par [`db/migrations/`](db/migrations/) (**14 tables au total**) :

| Domaine | Tables | Rôle principal |
| :--- | :--- | :--- |
| **Utilisateurs & Profils** | `users` | Comptes, rôles, statut `active`, avatar, bio & langage favori |
| **Catalogue & Pédagogie** | `problems`, `tags`, `problem_tags`, `test_cases`, `languages` | Énoncés, cycle de validation, jeux de tests visibles & cachés |
| **Soumissions & Évaluation** | `submissions`, `test_results`, `user_problem_progress`, `attempt_signals` | Exécutions Docker, verdicts par test, 1er `AC` idempotent & intégrité |
| **Classes & Matières** | `subjects`, `classes`, `class_members`, `class_problems` | Matières, codes d'inscription, effectifs et assignation d'exercices |

<details>
<summary><strong>Appliquer les migrations incrémentales sur une base existante</strong></summary>

```bash
for f in db/migrations/*.sql; do
  docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < "$f"
done
```

</details>

---

## Sécurité

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/security-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/security-light.svg">
  <img alt="Défense en profondeur CodeArena — 4 couches de sécurité" src="docs/assets/security-light.svg" width="100%">
</picture>

<br/><br/>

| Surface d'attaque | Mesure implémentée dans CodeArena | Composant clé |
| :--- | :--- | :--- |
| **Vol de mots de passe** | `PBKDF2WithHmacSHA512` (210 000 itérations, sel 32 o, clé 64 o — OWASP) + vérification fictive anti-énumération | `PasswordHasher` |
| **Vol / fixation de session** | `HttpSession` serveur, `JSESSIONID` `HttpOnly` + `SameSite=Lax`, `changeSessionId()` à la connexion/inscription | `AuthResource` |
| **CSRF & requêtes cross-site** | Double soumission `XSRF-TOKEN` (32 o `SecureRandom`, comparaison temps constant `MessageDigest.isEqual`) + contrôle `Origin` | `CsrfAndOriginFilter` |
| **Élévation de privilèges / Ban** | Sécurité *Deny-by-Default* sur toute méthode REST + re-vérification en base du rôle et du statut actif à chaque requête | `SessionAuthMechanism`, `DenyByDefaultFeature` |
| **Force brute** | Limitation par identifiant et adresse IP (`HTTP 429` après 5 échecs / 15 min) + limitation sur les codes classe | `LoginRateLimiter` |
| **Exécution de code non fiable** | Conteneurs Docker jetables `--network none --read-only --cap-drop ALL --pids-limit 64 --user 1000:1000` + quotas CPU/RAM | `DockerSandboxJudge` (`judge/`) |
| **Fuite des tests cachés** | Filtrage strict au niveau DTO (`input`, `expectedOutput`, `actualOutput` mis à `null` pour tout test non visible) | `TestResultDto`, `ProblemDetailDto` |

---

## Tests

```bash
# Suite complète Maven (153 tests : 12 tests Docker judge Java/Python + 141 tests backend JUnit 5)
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
mvn test

# Vérification Frontend (TypeScript strict + Build production Angular 19)
cd frontend && npx tsc --noEmit && npm run build
```

---

## Documentation technique

- [`docs/ARCHITECTURE_AND_DATA_MODEL.md`](docs/ARCHITECTURE_AND_DATA_MODEL.md) — Architecture Jakarta EE 10, modèle de données, DTOs et pipeline asynchrone de soumission
- [`docs/AUTH.md`](docs/AUTH.md) — Flux d'authentification, sessions, CSRF, paramètres PBKDF2 et matrice des permissions
- [`docs/RANKING.md`](docs/RANKING.md) — Calcul des points pondérés, gestion idempotente du premier `AC` et règles de départage

---

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/footer-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/footer-light.svg">
  <img alt="Lancer CodeArena en une commande avec Docker Compose" src="docs/assets/footer-light.svg" width="100%">
</picture>

</div>
