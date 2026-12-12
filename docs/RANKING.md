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
- **Ordering**:
  1. `points` descending
  2. `lastAcceptedAt` (`MAX(solved_at)`) ascending — earliest time of last solve wins ties
  3. `username` ascending (case-insensitive) as a deterministic fallback
- **Endpoint**: `GET /api/ranking` (`@RolesAllowed({"STUDENT", "TEACHER", "ADMIN"})`) returns:
  - `entries`: top 10 students with at least 1 solved problem (`rank`, `username`, `points`, `solvedCount`, `lastAcceptedAt`; emails are never exposed)
  - `myRank`: caller's rank among active students (`null` for `TEACHER` / `ADMIN`)
  - `totalUsers`: total number of active `STUDENT` accounts
  - `myPoints`, `mySolvedCount`: caller's totals (`0` for non-students)
