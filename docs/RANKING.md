# CodeArena Ranking (`A9`)

## Points System
- **Difficulty-weighted points**: `EASY = 1`, `MEDIUM = 2`, `HARD = 3` (stored on `problems.points`, matching `Difficulty.getDefaultPoints()`).
- Points are counted **once per distinct solved problem** when the user's first `AC` submission for that problem completes.

## Idempotent Recording (`user_problem_progress`)
- When `SubmissionWorker` completes a submission via `SubmissionTxHelper.completeSuccess(...)` inside its `REQUIRES_NEW` JTA transaction, a verdict of `AC` triggers `RankingService.recordFirstSolve(...)`.
- If `(user_id, problem_id)` does not yet exist in `user_problem_progress`, a row is inserted with `status = 'SOLVED'` and `solved_at = finishedAt`.
- If a row already exists with `status = 'SOLVED'`, it is left untouched (repeat `AC` or subsequent non-`AC` submissions never overwrite `solved_at` or award duplicate points).

## Leaderboard & Tie-Breaking
- **Eligible accounts**: only active `STUDENT` accounts (`role = 'STUDENT' AND active = true`). `TEACHER`, `ADMIN`, and deactivated users are excluded from ranking.
- **Ordering and rank**:
  - Entries are ordered by `points` descending, then `lastAcceptedAt` (`MAX(solved_at)`) ascending; username (case-insensitive) orders students deterministically within a tie.
  - Students with equal points and equal `lastAcceptedAt` share a competition rank. The next rank skips their tied positions (for example: `1, 2, 3, 3, 5`).
- **Endpoint**: `GET /api/ranking` (`@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})`) returns:
  - `entries`: top 10 students with at least 1 solved problem (`rank`, `username`, `points`, `solvedCount`, `lastAcceptedAt`; emails are never exposed)
  - `myRank`: caller's rank among active students (`null` for `TEACHER` / `ADMIN`)
  - `totalUsers`: total number of active `STUDENT` accounts
  - `myPoints`, `mySolvedCount`: caller's totals (`0` for non-students)
