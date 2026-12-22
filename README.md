<div align="center">

# CodeArena

**Plateforme académique d'exercices de programmation et juge en ligne isolé par Docker**

[![Java](https://img.shields.io/badge/Java-21-0A0A0A?style=flat-square&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Jakarta EE](https://img.shields.io/badge/Jakarta%20EE-10%20(WildFly%2034)-18181B?style=flat-square)](https://wildfly.org/)
[![Angular](https://img.shields.io/badge/Angular-19-27272A?style=flat-square&logo=angular&logoColor=white)](https://angular.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-3F3F46?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Sandboxed%20Judge-52525B?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)

[Présentation](#présentation) •
[Architecture](#architecture) •
[Comptes de test](#comptes-de-test) •
[Démarrage rapide](#démarrage-rapide) •
[Base de données](#base-de-données) •
[Sécurité](#sécurité) •
[Tests](#tests)

</div>

---

## Présentation

**CodeArena** est une plateforme web complète conçue pour l'enseignement de l'algorithmique et de la programmation. Elle permet aux enseignants de créer et structurer des exercices avec jeux de tests publics et privés, aux administrateurs de valider la qualité du catalogue et gérer les utilisateurs/classes, et aux étudiants de coder, exécuter et soumettre leurs solutions en **Java 21** et **Python 3** avec évaluation automatique dans des conteneurs Docker isolés.

### Fonctionnalités principales par rôle

| Espace | Fonctionnalités réalisées |
| :--- | :--- |
| **Étudiant (`STUDENT`)** | Inscription / connexion sécurisée, onboarding guidé (*ArenaBot*), inscription aux classes par code unique, catalogue filtrable par classe / chapitre / difficulté / statut (`Solved`, `Attempted`, `Unseen`), éditeur CodeMirror 6 (coloration syntaxique, thèmes clair/sombre, sauvegarde locale des brouillons), exécution rapide sur tests publics (*Run*), soumission asynchrone évaluée sur tests publics + cachés (*Submit*), historique détaillé des soumissions, classement pondéré par classe (`Easy = 1 pt`, `Medium = 2 pts`, `Hard = 3 pts`), personnalisation du profil (pseudo, avatar, bio, langage préféré) et calendrier d'activité type GitHub. |
| **Enseignant (`TEACHER`)** | Tableau de bord dédié, gestion complète des classes (création, régénération de code, ajout/retrait d'étudiants en lot, consultation du classement et de l'activité filtrable), atelier de création/édition d'exercices (`DRAFT` → `PENDING` → `PUBLISHED` / `CHANGES_REQUESTED`), gestion des tests visibles et cachés, calcul automatique des sorties attendues via solution de référence dans Docker, mode prévisualisation, assistance de rédaction à partir de supports de cours PDF/texte, suivi de progression par chapitre (matrice + export CSV) et revue des alertes d'intégrité académique. |
| **Administrateur (`ADMIN`)** | Tableau de bord global (statistiques, taux d'acceptation, répartition des rôles), file de validation pédagogique (`PENDING` → `PUBLISHED` ou `CHANGES_REQUESTED` avec commentaire), gestion globale des matières et des classes (réassignation d'enseignant, recherche d'étudiants), gestion des comptes utilisateurs (changement de rôle, bannissement immédiat avec révocation de session). |

---

## Architecture

L'application repose sur une architecture **Jakarta EE 10** en couches déployée sous forme d'archive WAR unique (`backend.war`) sur **WildFly 34**, derrière un reverse proxy **Nginx** qui sert également la SPA **Angular 19** sur la même origine (évitant toute exposition CORS).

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

### Structure du dépôt

```text
CodeArena_JEE/
├── backend/                     # Application Jakarta EE 10 (WAR WildFly 34)
│   └── src/main/java/com/codearena/
│       ├── auth/                # Authentification par session, PBKDF2, CSRF, RateLimiter, DenyByDefault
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
├── docs/                        # Documentation technique détaillée (architecture, auth, ranking)
├── docker-compose.yml           # Orchestration complète (db, runners, app, web)
└── pom.xml                      # Build Maven multi-modules (judge + backend)
```

---

## Comptes de test

Lorsque `CODEARENA_SEED_DEMO=true` (activé par défaut dans le profil `fullstack` de `docker-compose.yml`), `StartupBean` initialise automatiquement les **3 matières**, **3 classes**, **12 exercices corrigés** (5 Easy, 5 Medium, 2 Hard) et les comptes officiels suivants :

| Rôle | Login (Email) | Mot de passe |
| :--- | :--- | :--- |
| **Administrateur (`ADMIN`)** | `ENSIASD@admin.com` | `ENSIASD2026` |
| **Enseignant (`TEACHER`)** | `ENSIASD@TEACHER.com` | `ENSIASD2026` |
| **Étudiant (`STUDENT`)** | `ENSIASD@STUDENT.com` | `ENSIASD2026` |

> La connexion accepte indifféremment les majuscules/minuscules sur l'email ou le nom d'utilisateur (`LOWER(email) = LOWER(?)`). Des comptes camarades de classe supplémentaires (`student2` à `student12` et `teacher2`, mot de passe `ENSIASD2026`) sont également pré-remplis afin d'alimenter les classements et tester l'isolation entre enseignants.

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

1. **Démarrer PostgreSQL et construire les images runners** :
   ```bash
   docker compose up -d db
   docker build -t codearena-runner-java:local docker/runner-java
   docker build -t codearena-runner-python:local docker/runner-python
   ```
2. **Compiler le backend et déployer sur WildFly (`http://localhost:8080`, context root `/`)** :
   ```bash
   mvn -DskipTests install
   ```
   La datasource JTA (`java:app/jdbc/CodeArenaDS`) et le pilote PostgreSQL (`42.7.4`) sont embarqués dans `backend/src/main/webapp/WEB-INF/web.xml` et `backend/pom.xml` : aucune modification manuelle de `standalone.xml` n'est nécessaire.
3. **Lancer le frontend Angular (`http://localhost:4200`)** :
   ```bash
   cd frontend
   npm install
   npm start
   ```

---

## Base de données

Le schéma PostgreSQL suit une approche **Database-First** (`hibernate.hbm2ddl.auto=none`) définie dans [`db/init.sql`](db/init.sql) et étendue de manière idempotente par [`db/migrations/`](db/migrations/) (**14 tables au total**) :

| Groupe | Tables |
| :--- | :--- |
| **Utilisateurs & Profils** | `users` |
| **Catalogue & Pédagogie** | `problems`, `tags`, `problem_tags`, `test_cases`, `languages` |
| **Soumissions & Évaluation** | `submissions`, `test_results`, `user_problem_progress`, `attempt_signals` |
| **Classes & Matières** | `subjects`, `classes`, `class_members`, `class_problems` |

Pour appliquer toutes les migrations sur une base existante :

```bash
for f in db/migrations/*.sql; do
  docker compose exec -T db psql -U codearena -d codearena -v ON_ERROR_STOP=1 < "$f"
done
```

---

## Sécurité

- **Hachage des mots de passe** : `PBKDF2WithHmacSHA512` (210 000 itérations, sel de 32 octets, clé dérivée de 64 octets — recommandations OWASP) + vérification fictive anti-énumération temporelle.
- **Sessions & Cookies** : `HttpSession` côté serveur (`JSESSIONID` `HttpOnly`, `SameSite=Lax`, rotation d'ID de session à la connexion/inscription contre la fixation de session, `Secure` configurable via `CODEARENA_COOKIE_SECURE=true`).
- **Protection CSRF & Origine** : double soumission par jeton `XSRF-TOKEN` (`SecureRandom` 32 octets, comparaison temps constant `MessageDigest.isEqual`) + contrôle de l'en-tête `Origin` via `CsrfAndOriginFilter`.
- **Contrôle d'accès Deny-by-Default** : `SessionAuthMechanism` recharge le rôle et le statut `active` en base à chaque requête (effet immédiat en cas de bannissement, réponse explicite `403 ACCOUNT_BANNED` à la connexion) ; `DenyByDefaultFeature` bloque toute méthode REST sans `@PermitAll` / `@RolesAllowed`.
- **Anti brute-force** : `LoginRateLimiter` par identifiant et adresse IP (HTTP `429` après 5 échecs sur 15 min) + limitation des tentatives de code classe.
- **Isolation des tests cachés & sandbox Docker** : les entrées/sorties des tests privés ne sont jamais exposées dans les DTOs étudiants ; le code soumis s'exécute dans des conteneurs jetables `--network none --read-only --cap-drop ALL --pids-limit 64 --user 1000:1000` avec limites strictes de temps et de mémoire.

---

## Tests

### Suite complète Backend & Juge Docker (Maven)

```bash
# Construire les runners puis exécuter tous les tests (judge + backend)
docker build -t codearena-runner-java:local docker/runner-java
docker build -t codearena-runner-python:local docker/runner-python
mvn test
```

### Vérification Frontend (TypeScript strict + Build production)

```bash
cd frontend
npx tsc --noEmit
npm run build
```

---

## Documentation technique

- [`docs/ARCHITECTURE_AND_DATA_MODEL.md`](docs/ARCHITECTURE_AND_DATA_MODEL.md) — Architecture Jakarta EE, modèle de données, DTOs et pipeline asynchrone de soumission
- [`docs/AUTH.md`](docs/AUTH.md) — Flux d'authentification, sessions, CSRF, paramètres PBKDF2 et matrice des permissions
- [`docs/RANKING.md`](docs/RANKING.md) — Calcul des points pondérés, gestion idempotente du premier `AC` et règles de départage
