<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg">
  <img alt="CodeArena — Academic Online Judge & Docker Sandbox" src="docs/assets/banner-light.svg" width="100%">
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
  <a href="#architecture"><strong>Architecture</strong></a> &nbsp;·&nbsp;
  <a href="#comptes-de-test"><strong>Comptes de test</strong></a> &nbsp;·&nbsp;
  <a href="#démarrage-rapide"><strong>Démarrage rapide</strong></a> &nbsp;·&nbsp;
  <a href="#base-de-données"><strong>Base de données</strong></a> &nbsp;·&nbsp;
  <a href="#sécurité"><strong>Sécurité</strong></a> &nbsp;·&nbsp;
  <a href="#tests"><strong>Tests</strong></a>
</p>

</div>

---

## Présentation

**CodeArena** est une plateforme web académique d'entraînement et d'évaluation automatique en programmation (**Java 21** et **Python 3**). Conçue pour les écoles d'ingénieurs et universités, elle réunit un atelier pédagogique pour les enseignants, un circuit de validation qualité pour les administrateurs et un environnement de développement intégré (*CodeMirror 6* + juge asynchrone isolé dans **Docker**) pour les étudiants.

<table>
  <tr>
    <td width="110" align="center" valign="middle">
      <img src="docs/assets/arenabot-badge.svg" alt="ArenaBot — Guide interactif étudiant" width="92" />
    </td>
    <td>
      <strong>Expérience guidée par ArenaBot</strong><br/>
      Dès la première connexion étudiante, la mascotte animée <strong>ArenaBot</strong> présente l'espace de travail en 5 étapes interactives (catalogue, classes, classement, profil GitHub & raccourcis <code>Ctrl+K</code>) — rejouable ou quittable à tout moment. L'interface propose également les thèmes <strong>Clair / Sombre</strong>, des transitions fluides entre rubriques et une ambiance saisonnière automatique activable dans la barre de navigation.
    </td>
  </tr>
</table>

### Fonctionnalités principales par rôle

| Espace | Fonctionnalités réalisées |
| :--- | :--- |
| **Étudiant (`STUDENT`)** | Inscription / connexion sécurisée, guide interactif **ArenaBot**, inscription aux classes par code unique, catalogue filtrable par classe / chapitre / difficulté / statut (`Solved`, `Attempted`, `Untouched`), palette rapide `Ctrl+K`, éditeur **CodeMirror 6** split-pane redimensionnable (coloration syntaxique, thèmes clair/sombre, sauvegarde locale des brouillons), exécution rapide sur tests publics (*Run Samples*), soumission asynchrone évaluée sur tests publics + cachés (*Submit*), historique détaillé, classement pondéré par classe (`Easy = 1 pt`, `Medium = 2 pts`, `Hard = 3 pts`), personnalisation du profil (pseudo, avatar, bio, langage favori) et heatmap d'activité type GitHub. |
| **Enseignant (`TEACHER`)** | Tableau de bord analytique (KPIs, anneau d'état des exercices, aperçu des classes), gestion complète des classes (création, régénération de code, ajout/retrait d'étudiants en lot, classement et soumissions filtrables), studio de création d'exercices au choix (**Éditeur manuel** ou **Course Studio** avec extraction PDF/texte), cycle de vie (`DRAFT` → `PENDING` → `PUBLISHED` / `CHANGES_REQUESTED`), calcul automatique des sorties attendues via solution de référence dans Docker, mode prévisualisation, matrice de progression par chapitre (+ export CSV) et suivi des signaux d'intégrité académique. |
| **Administrateur (`ADMIN`)** | Tableau de bord global (utilisateurs, répartition des rôles, verdicts 24h), file de validation pédagogique (`PENDING` → `PUBLISHED` ou `CHANGES_REQUESTED` avec commentaire), gestion globale des matières et des classes (réassignation d'enseignant, recherche d'étudiants), administration des comptes (changement de rôle, bannissement immédiat avec révocation de session). |

---

## Aperçu de l'interface

<div align="center">
  <img src="docs/assets/preview-workspace.png" alt="Espace Étudiant — CodeMirror 6 Java 21 & Juge Docker Accepted" width="100%" />
  <p><em>Espace de résolution étudiant : énoncé Markdown redimensionnable, éditeur CodeMirror 6 (Java 21 / Python 3) et verdict instantané du juge Docker isolé.</em></p>
</div>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/preview-teacher.png" alt="Tableau de bord Enseignant" width="100%" />
      <br/><sub><strong>Portail Enseignant</strong> — Tableau de bord, classes, studio d'exercices & progression</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/preview-admin.png" alt="Tableau de bord Administrateur" width="100%" />
      <br/><sub><strong>Portail Administrateur</strong> — Gouvernance globale, statistiques & validation</sub>
    </td>
  </tr>
</table>

---

## Architecture

L'application repose sur une architecture **Jakarta EE 10** en couches déployée sous forme d'archive WAR unique (`backend.war`) sur **WildFly 34**, derrière un reverse proxy **Nginx** qui sert également la SPA **Angular 19** sur la même origine (éliminant toute exposition CORS).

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

<details>
<summary><strong>Voir l'arborescence complète du dépôt</strong></summary>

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

Lorsque `CODEARENA_SEED_DEMO=true` (activé par défaut dans le profil `fullstack` de `docker-compose.yml`), `StartupBean` initialise automatiquement **3 matières**, **3 classes**, **12 exercices corrigés** (5 Easy, 5 Medium, 2 Hard) et les comptes officiels suivants :

| Rôle | Login (Email) | Mot de passe |
| :--- | :--- | :--- |
| **Administrateur (`ADMIN`)** | `ENSIASD@admin.com` | `ENSIASD2026` |
| **Enseignant (`TEACHER`)** | `ENSIASD@TEACHER.com` | `ENSIASD2026` |
| **Étudiant (`STUDENT`)** | `ENSIASD@STUDENT.com` | `ENSIASD2026` |

> La connexion accepte indifféremment les majuscules/minuscules sur l'email ou le nom d'utilisateur (`LOWER(email) = LOWER(?)`). Des comptes supplémentaires (`student2` à `student12` et `teacher2`, mot de passe `ENSIASD2026`) sont également pré-remplis afin d'alimenter les classements et démontrer l'isolation entre classes et enseignants.

---

## Démarrage rapide

### Option A — Stack complète en une commande (Docker Compose)

Prérequis : **Docker Desktop** (ou Docker Engine + Compose v2).

```bash
docker compose --profile fullstack up --build -d
```

- **Interface web** : `http://localhost:8088`
- **Health check API** : `http://localhost:8088/api/hello` → `{"status":"UP","tablesInDb":14,"message":"Hello from CodeArena!"}`
- **Arrêt** : `docker compose --profile fullstack down`

> *Note d'architecture* : dans ce profil local, le conteneur `app` monte `/var/run/docker.sock` pour lancer les conteneurs éphémères `runner-java` et `runner-python`. Dans un déploiement cloud sans socket Docker, l'exécution de code doit être déléguée à un service d'exécution dédié ou à un moteur sandboxé côté conteneur.

### Option B — Développement local (WildFly + Angular hot-reload)

```bash
# 1. Démarrer PostgreSQL et construire les images runners
docker compose up -d db
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python

# 2. Compiler le backend (datasource CodeArenaDS + pilote PostgreSQL embarqués dans web.xml)
mvn -DskipTests install

# 3. Lancer le frontend Angular sur http://localhost:4200
cd frontend && npm install && npm start
```

---

## Base de données

Le schéma PostgreSQL suit une approche **Database-First** (`hibernate.hbm2ddl.auto=none`) définie dans [`db/init.sql`](db/init.sql) et étendue de manière idempotente par [`db/migrations/`](db/migrations/) (**14 tables au total**) :

| Domaine | Tables |
| :--- | :--- |
| **Utilisateurs & Profils** | `users` |
| **Catalogue & Pédagogie** | `problems`, `tags`, `problem_tags`, `test_cases`, `languages` |
| **Soumissions & Évaluation** | `submissions`, `test_results`, `user_problem_progress`, `attempt_signals` |
| **Classes & Matières** | `subjects`, `classes`, `class_members`, `class_problems` |

<details>
<summary><strong>Appliquer les migrations SQL sur une base existante</strong></summary>

```bash
for f in db/migrations/*.sql; do
  docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < "$f"
done
```

</details>

---

## Sécurité

- **Hachage des mots de passe** : `PBKDF2WithHmacSHA512` (210 000 itérations, sel de 32 octets, clé dérivée de 64 octets — recommandations OWASP) + vérification fictive anti-énumération temporelle.
- **Sessions & Cookies** : `HttpSession` côté serveur (`JSESSIONID` `HttpOnly`, `SameSite=Lax`, rotation d'ID de session à la connexion/inscription contre la fixation de session, `Secure` configurable via `CODEARENA_COOKIE_SECURE=true`).
- **Protection CSRF & Origine** : double soumission par jeton `XSRF-TOKEN` (`SecureRandom` 32 octets, comparaison temps constant `MessageDigest.isEqual`) + contrôle de l'en-tête `Origin` via `CsrfAndOriginFilter`.
- **Contrôle d'accès Deny-by-Default** : `SessionAuthMechanism` recharge le rôle et le statut `active` en base à chaque requête (révocation immédiate en cas de bannissement, réponse explicite `403 ACCOUNT_BANNED`) ; `DenyByDefaultFeature` bloque toute méthode REST sans `@PermitAll` / `@RolesAllowed`.
- **Anti brute-force** : `LoginRateLimiter` par identifiant et IP (`HTTP 429` après 5 échecs sur 15 min) + limitation des tentatives sur les codes classe.
- **Isolation des tests cachés & sandbox Docker** : les entrées/sorties des tests privés ne sont jamais exposées dans les DTOs étudiants ; le code soumis s'exécute dans des conteneurs jetables `--network none --read-only --cap-drop ALL --pids-limit 64 --user 1000:1000` avec limites strictes de temps et de mémoire.

---

## Tests

```bash
# Suite complète Maven (153 tests : 12 tests Docker judge + 141 tests backend JUnit 5)
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
mvn test

# Vérification Frontend (TypeScript strict + Build production Angular 19)
cd frontend && npx tsc --noEmit && npm run build
```

---

## Documentation technique

- [`docs/ARCHITECTURE_AND_DATA_MODEL.md`](docs/ARCHITECTURE_AND_DATA_MODEL.md) — Architecture Jakarta EE, modèle de données, DTOs et pipeline asynchrone de soumission
- [`docs/AUTH.md`](docs/AUTH.md) — Flux d'authentification, sessions, CSRF, paramètres PBKDF2 et matrice des permissions
- [`docs/RANKING.md`](docs/RANKING.md) — Calcul des points pondérés, gestion idempotente du premier `AC` et règles de départage

---

<div align="center">
  <sub>Conçu avec rigueur — <strong>CodeArena</strong> · Java 21 · Jakarta EE 10 · Angular 19 · PostgreSQL 16 · Docker</sub>
</div>
