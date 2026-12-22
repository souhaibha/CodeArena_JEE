# CodeArena Authentication & Authorization (`com.codearena.auth`)

## 1. Login Flow
1. The Angular client calls `GET /api/auth/csrf` on startup to obtain a session-bound `XSRF-TOKEN` cookie.
2. The user submits `POST /api/auth/login` with `{ "login": "<username or email>", "password": "..." }` and header `X-XSRF-TOKEN`.
3. `LoginRateLimiter` checks an in-memory `ConcurrentHashMap` keyed by both login identifier and client IP. After 5 failures in 15 minutes, further attempts return `429` with an explicit rate-limit message.
4. `UserRepository` looks up the user case-insensitively on username or email via a parameterized JDBC `PreparedStatement` on `java:app/jdbc/CodeArenaDS`. If no user exists, `PasswordHasher.verifyDummy()` still runs a full PBKDF2 verification to prevent user enumeration by timing.
5. Wrong passwords return `401` with `"Invalid username or password."`. If credentials match an inactive/banned account (`active = false`), login returns `403` with `{"error":"ACCOUNT_BANNED"}`.
6. On successful login or student registration (`POST /api/auth/register`), `request.changeSessionId()` rotates the session ID (preventing session fixation), the user ID is stored in the `HttpSession`, and `CsrfTokenService` rotates the `XSRF-TOKEN` cookie.

## 2. Session & CSRF Flow
- **Session cookie (`JSESSIONID`)**: server-side `HttpSession`, `tracking-mode=COOKIE`, `HttpOnly=true`, 30-minute timeout (`web.xml` + `SessionCookieConfigListener`), `SameSite=Lax` via `WEB-INF/undertow-handlers.conf` (`samesite-cookie(mode=LAX)`). Set `CODEARENA_COOKIE_SECURE=true` in production HTTPS environments.
- **CSRF protection**: `CsrfTokenService` generates 32 random bytes from `SecureRandom` (Base64URL), stores it in the `HttpSession`, and sends it in `XSRF-TOKEN` (`Path=/`, `SameSite=Lax`, readable by Angular). `CsrfAndOriginFilter` rejects `POST`, `PUT`, `PATCH`, and `DELETE` requests (including `/login` and `/register`) with `403` when `X-XSRF-TOKEN` is missing or fails constant-time comparison (`MessageDigest.isEqual`), or when a present `Origin` header does not match the allowed origin.
- **Logout**: `POST /api/auth/logout` invalidates the `HttpSession`, calls `request.logout()`, and expires `XSRF-TOKEN`.

## 3. How Roles Are Checked
- `SessionAuthMechanism` implements Jakarta Security's `HttpAuthenticationMechanism`. On every authenticated request, it queries `users.active` and `users.role` by primary key (`UserRepository.findStatusAndRoleById`).
  - If the user was banned (`active = false`), the session is invalidated immediately and `401` (`{"error":"ACCOUNT_BANNED"}`) is returned.
  - Otherwise, `context.notifyContainerAboutLogin(CallerPrincipal, Set.of(role))` binds the fresh DB role (`STUDENT`, `TEACHER`, or `ADMIN`) to the container `SecurityContext`.
- Endpoints declare `@PermitAll` or `@RolesAllowed(...)`. `DenyByDefaultFeature` (`DynamicFeature`) rejects (`403`) any resource method missing a security annotation.
- `AdminBootstrap` (`@Singleton @Startup`) creates one `ADMIN` at startup only if no admin exists and `CODEARENA_ADMIN_USERNAME`, `CODEARENA_ADMIN_EMAIL`, and `CODEARENA_ADMIN_PASSWORD` are all set.
- `StartupBean` always ensures the Java and Python runner language records exist. It seeds the evaluation accounts (`ENSIASD@admin.com`, `ENSIASD@TEACHER.com`, `ENSIASD@STUDENT.com` with password `ENSIASD2026`) and 12 initial problems only when `CODEARENA_SEED_DEMO=true`; the default is `false`. The fullstack development Compose profile sets this flag to `true`. Seed account passwords use `PasswordHasher`, and a hashing failure aborts startup rather than storing a plaintext fallback.

## 4. Password Hash Parameters & Why
- `PasswordHasher` uses Jakarta Security's `Pbkdf2PasswordHash` configured with:
  - Algorithm: `PBKDF2WithHmacSHA512`
  - Iterations: `210,000`
  - Salt size: `32` bytes
  - Derived key size: `64` bytes
- **Why**: These match the OWASP Password Storage Cheat Sheet recommendation for PBKDF2-HMAC-SHA512, making offline brute-force attacks expensive while keeping login verification fast on a standard JVM.

## 5. Class and subject permissions

| Endpoint | STUDENT | TEACHER | ADMIN |
|---|---|---|---|
| `GET /api/subjects` | Any authenticated user | Any authenticated user | Any authenticated user |
| `POST /api/subjects`, `PATCH /api/subjects/{id}` | — | — | Create or rename |
| `GET /api/classes` | — | Own classes only | All classes |
| `POST /api/classes` | — | Create for self | Create (optionally assign a teacher) |
| `GET /api/classes/{id}` | Member only | Owner only | Any class |
| `PATCH /api/classes/{id}`, `GET /api/classes/{id}/members`, member removal | — | Own class only | Any class |
| `POST /api/classes/{id}/members` | — | Own class only | Add students (up to 100) |
| `GET /api/classes/{id}/problems` | Member only | Owner only | Any class |
| `PUT/DELETE /api/classes/{id}/problems/{problemId}` | — | Own published problem to own class | Any published problem to any class |
| `GET /api/classes/{id}/submissions` | — | Own class only | Any class |
| `POST /api/classes/join`, `GET /api/me/classes` | Join by code / list own classes | — | — |
| `GET /api/admin/students` | — | — | Search students and their classes |
| `PATCH /api/admin/classes/{id}/teacher` | — | — | Reassign teacher |
| `GET /api/dashboard/teacher` | — | Own dashboard | — |
| `GET /api/dashboard/admin` | — | — | Global dashboard |
| `GET /api/dashboard/student` | Own class dashboard | — | — |
| `GET /api/ranking?classId=...` | Required; member classes only | Required; owned classes only | Optional; any class |
| `GET /api/ranking` | — | — | All students |

Student problem catalog, details, sample runs, submissions, and submission details are restricted
to published problems assigned to one of the student's classes. Unassigned or out-of-class
problems return 404. Only students may create persisted submissions; teachers and admins may
use sample Run to preview problems they authored (admins may preview any problem). Teachers
and admins access rankings only from a class detail page and only within their class scope.

Class ownership and membership checks run in the service layer as well as endpoint role checks.
Join codes return the same 404 for unknown and archived codes. Student class responses omit email;
teacher member lists include username, email, and solved count.
