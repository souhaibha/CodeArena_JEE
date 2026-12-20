package com.codearena.repository;

import com.codearena.dto.AttemptSignalDto;
import com.codearena.dto.FlaggedAttemptDto;
import com.codearena.dto.TeacherProgressResponse;
import com.codearena.service.IntegrityService;
import com.codearena.service.ServiceException;
import jakarta.annotation.Resource;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.ws.rs.core.Response;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * JDBC repository supporting Post-MVP teacher features:
 * - Integrity signals & flagged attempts review (Section 10)
 * - Teacher chapter progress matrix (Section 4.1 & 11.4)
 */
@ApplicationScoped
public class PostMvpRepository {

    public record SubmissionOwnership(
            long submissionId,
            long problemId,
            long authorId,
            long studentId,
            String verdict,
            String reviewStatus
    ) {
    }

    @Resource(lookup = "java:app/jdbc/CodeArenaDS")
    private DataSource dataSource;

    public PostMvpRepository() {
    }

    public PostMvpRepository(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    public AttemptSignalDto upsertSignal(
            long userId,
            long problemId,
            int awayMsDelta,
            int awayCountDelta,
            int pastedCharsDelta,
            int typedCharsDelta,
            boolean locked,
            int focusThresholdSeconds
    ) {
        String sql = """
                INSERT INTO attempt_signals (user_id, problem_id, away_ms, away_count, pasted_chars, typed_chars, locked, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, now())
                ON CONFLICT (user_id, problem_id) DO UPDATE SET
                    away_ms      = attempt_signals.away_ms + EXCLUDED.away_ms,
                    away_count   = attempt_signals.away_count + EXCLUDED.away_count,
                    pasted_chars = attempt_signals.pasted_chars + EXCLUDED.pasted_chars,
                    typed_chars  = attempt_signals.typed_chars + EXCLUDED.typed_chars,
                    locked       = attempt_signals.locked OR EXCLUDED.locked,
                    updated_at   = now()
                RETURNING user_id, problem_id, away_ms, away_count, pasted_chars, typed_chars, locked
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setLong(2, problemId);
            ps.setInt(3, Math.max(0, awayMsDelta));
            ps.setInt(4, Math.max(0, awayCountDelta));
            ps.setInt(5, Math.max(0, pastedCharsDelta));
            ps.setInt(6, Math.max(0, typedCharsDelta));
            ps.setBoolean(7, locked);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapSignal(rs, focusThresholdSeconds);
                }
                throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Failed to persist attempt signal");
            }
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while saving attempt signals");
        }
    }

    public Optional<AttemptSignalDto> findSignal(long userId, long problemId, int focusThresholdSeconds) {
        String sql = """
                SELECT user_id, problem_id, away_ms, away_count, pasted_chars, typed_chars, locked
                FROM attempt_signals
                WHERE user_id = ? AND problem_id = ?
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            ps.setLong(2, problemId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapSignal(rs, focusThresholdSeconds));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while reading attempt signals");
        }
    }

    public List<FlaggedAttemptDto> listFlagsForProblem(long problemId, int focusThresholdSeconds) {
        String sql = """
                SELECT s.id AS submission_id,
                       u.id AS student_id,
                       u.username AS student_username,
                       l.code AS language_code,
                       s.verdict,
                       s.passed_count,
                       s.total_count,
                       s.runtime_ms,
                       s.created_at,
                       s.review_status,
                       s.source_code,
                       COALESCE(a.away_ms, 0) AS away_ms,
                       COALESCE(a.away_count, 0) AS away_count,
                       COALESCE(a.pasted_chars, 0) AS pasted_chars,
                       COALESCE(a.typed_chars, 0) AS typed_chars
                FROM submissions s
                JOIN users u ON u.id = s.user_id
                JOIN languages l ON l.id = s.language_id
                LEFT JOIN attempt_signals a ON a.user_id = s.user_id AND a.problem_id = s.problem_id
                WHERE s.problem_id = ?
                  AND (
                      s.review_status <> 'CLEAN'
                      OR COALESCE(a.away_ms, 0) > 0
                      OR COALESCE(a.pasted_chars, 0) > 0
                  )
                ORDER BY
                    CASE s.review_status
                        WHEN 'FLAGGED' THEN 0
                        WHEN 'INVALIDATED' THEN 1
                        WHEN 'CLEARED' THEN 2
                        ELSE 3
                    END,
                    s.created_at DESC
                LIMIT 100
                """;
        List<FlaggedAttemptDto> result = new ArrayList<>();
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, problemId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    int awayMs = rs.getInt("away_ms");
                    int awayCount = rs.getInt("away_count");
                    int pasted = rs.getInt("pasted_chars");
                    int typed = rs.getInt("typed_chars");
                    double pasteRatio = IntegrityService.computePasteRatio(pasted, typed);
                    String flagReason = IntegrityService.explainFlagReason(awayMs, pasted, typed, focusThresholdSeconds);
                    Timestamp ts = rs.getTimestamp("created_at");
                    Integer runtimeMs = rs.getObject("runtime_ms") != null ? rs.getInt("runtime_ms") : null;

                    result.add(new FlaggedAttemptDto(
                            rs.getLong("submission_id"),
                            rs.getLong("student_id"),
                            rs.getString("student_username"),
                            rs.getString("language_code"),
                            rs.getString("verdict"),
                            rs.getInt("passed_count"),
                            rs.getInt("total_count"),
                            runtimeMs,
                            ts != null ? ts.toInstant().toString() : null,
                            rs.getString("review_status"),
                            awayMs,
                            awayCount,
                            pasted,
                            typed,
                            pasteRatio,
                            rs.getString("source_code"),
                            flagReason
                    ));
                }
            }
            return result;
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while loading flagged attempts");
        }
    }

    public Optional<SubmissionOwnership> findSubmissionOwnership(long submissionId) {
        String sql = """
                SELECT s.id, s.problem_id, p.author_id, s.user_id, s.verdict, s.review_status
                FROM submissions s
                JOIN problems p ON p.id = s.problem_id
                WHERE s.id = ?
                """;
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, submissionId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(new SubmissionOwnership(
                            rs.getLong("id"),
                            rs.getLong("problem_id"),
                            rs.getLong("author_id"),
                            rs.getLong("user_id"),
                            rs.getString("verdict"),
                            rs.getString("review_status")
                    ));
                }
                return Optional.empty();
            }
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while verifying submission ownership");
        }
    }

    /**
     * Updates submission review_status and keeps user_problem_progress synchronized
     * so INVALIDATED submissions are excluded from class leaderboards (Section 5.5 & 10.3).
     */
    public void applyReviewDecision(long submissionId, long studentId, long problemId, String nextReviewStatus) {
        try (Connection conn = dataSource.getConnection()) {
            boolean originalAutoCommit = conn.getAutoCommit();
            conn.setAutoCommit(false);
            try {
                try (PreparedStatement ps = conn.prepareStatement(
                        "UPDATE submissions SET review_status = ? WHERE id = ?")) {
                    ps.setString(1, nextReviewStatus);
                    ps.setLong(2, submissionId);
                    ps.executeUpdate();
                }

                // Recompute earliest valid (non-invalidated) AC submission for (studentId, problemId)
                Timestamp earliestValidAc = null;
                try (PreparedStatement ps = conn.prepareStatement("""
                        SELECT MIN(COALESCE(finished_at, created_at))
                        FROM submissions
                        WHERE user_id = ? AND problem_id = ?
                          AND verdict = 'AC'
                          AND review_status <> 'INVALIDATED'
                        """)) {
                    ps.setLong(1, studentId);
                    ps.setLong(2, problemId);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) {
                            earliestValidAc = rs.getTimestamp(1);
                        }
                    }
                }

                if (earliestValidAc != null) {
                    try (PreparedStatement ps = conn.prepareStatement("""
                            INSERT INTO user_problem_progress (user_id, problem_id, status, solved_at)
                            VALUES (?, ?, 'SOLVED', ?)
                            ON CONFLICT (user_id, problem_id) DO UPDATE SET
                                status = 'SOLVED',
                                solved_at = EXCLUDED.solved_at
                            """)) {
                        ps.setLong(1, studentId);
                        ps.setLong(2, problemId);
                        ps.setTimestamp(3, earliestValidAc);
                        ps.executeUpdate();
                    }
                } else {
                    try (PreparedStatement ps = conn.prepareStatement("""
                            UPDATE user_problem_progress
                            SET status = 'IN_PROGRESS', solved_at = NULL
                            WHERE user_id = ? AND problem_id = ?
                            """)) {
                        ps.setLong(1, studentId);
                        ps.setLong(2, problemId);
                        ps.executeUpdate();
                    }
                }

                conn.commit();
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(originalAutoCommit);
            }
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while saving integrity review decision");
        }
    }

    public TeacherProgressResponse loadTeacherProgress(
            long actorId,
            boolean isAdmin,
            Long classIdFilter,
            String chapterFilter
    ) {
        try (Connection conn = dataSource.getConnection()) {
            // 1. Load teacher's active classes (or all active classes for Admin)
            List<TeacherProgressResponse.ClassOption> classes = new ArrayList<>();
            String classSql = isAdmin
                    ? """
                      SELECT c.id, c.name, s.name AS subject_name
                      FROM classes c JOIN subjects s ON s.id = c.subject_id
                      WHERE c.archived = FALSE
                      ORDER BY c.name ASC
                      """
                    : """
                      SELECT c.id, c.name, s.name AS subject_name
                      FROM classes c JOIN subjects s ON s.id = c.subject_id
                      WHERE c.teacher_id = ? AND c.archived = FALSE
                      ORDER BY c.name ASC
                      """;
            try (PreparedStatement ps = conn.prepareStatement(classSql)) {
                if (!isAdmin) {
                    ps.setLong(1, actorId);
                }
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        classes.add(new TeacherProgressResponse.ClassOption(
                                rs.getLong("id"),
                                rs.getString("name"),
                                rs.getString("subject_name")
                        ));
                    }
                }
            }

            Set<Long> allowedClassIds = new LinkedHashSet<>();
            for (var c : classes) {
                if (classIdFilter == null || classIdFilter.equals(c.id())) {
                    allowedClassIds.add(c.id());
                }
            }
            if (classIdFilter != null && !allowedClassIds.contains(classIdFilter)) {
                throw ServiceException.forbidden("You do not have access to this class");
            }

            // 2. Load published problems visible to these classes (or authored by teacher)
            Map<Long, List<String>> tagsByProblem = new HashMap<>();
            try (PreparedStatement ps = conn.prepareStatement("""
                    SELECT pt.problem_id, t.name
                    FROM problem_tags pt
                    JOIN tags t ON t.id = pt.tag_id
                    ORDER BY t.name ASC
                    """);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    tagsByProblem.computeIfAbsent(rs.getLong(1), k -> new ArrayList<>()).add(rs.getString(2));
                }
            }

            List<TeacherProgressResponse.ProgressProblem> allProblems = new ArrayList<>();
            String problemSql;
            if (classIdFilter != null) {
                problemSql = """
                        SELECT DISTINCT p.id, p.title, p.difficulty
                        FROM problems p
                        JOIN class_problems cp ON cp.problem_id = p.id
                        WHERE cp.class_id = ? AND p.status = 'PUBLISHED'
                        ORDER BY p.id ASC
                        """;
            } else if (isAdmin) {
                problemSql = """
                        SELECT p.id, p.title, p.difficulty
                        FROM problems p
                        WHERE p.status = 'PUBLISHED'
                        ORDER BY p.id ASC
                        """;
            } else {
                problemSql = """
                        SELECT DISTINCT p.id, p.title, p.difficulty
                        FROM problems p
                        LEFT JOIN class_problems cp ON cp.problem_id = p.id
                        LEFT JOIN classes c ON c.id = cp.class_id
                        WHERE p.status = 'PUBLISHED'
                          AND (p.author_id = ? OR (c.teacher_id = ? AND c.archived = FALSE))
                        ORDER BY p.id ASC
                        """;
            }

            try (PreparedStatement ps = conn.prepareStatement(problemSql)) {
                if (classIdFilter != null) {
                    ps.setLong(1, classIdFilter);
                } else if (!isAdmin) {
                    ps.setLong(1, actorId);
                    ps.setLong(2, actorId);
                }
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        long pid = rs.getLong("id");
                        List<String> tags = tagsByProblem.getOrDefault(pid, List.of());
                        String chapter = resolveChapterName(tags);
                        allProblems.add(new TeacherProgressResponse.ProgressProblem(
                                pid,
                                rs.getString("title"),
                                rs.getString("difficulty"),
                                chapter,
                                tags
                        ));
                    }
                }
            }

            // 3. Load enrolled active students in allowed classes
            Map<Long, String> studentNames = new LinkedHashMap<>();
            Map<Long, Set<String>> studentClassNames = new HashMap<>();
            if (!allowedClassIds.isEmpty()) {
                String studentSql = isAdmin && classIdFilter == null
                        ? """
                          SELECT u.id, u.username, c.name AS class_name
                          FROM class_members cm
                          JOIN classes c ON c.id = cm.class_id
                          JOIN users u ON u.id = cm.student_id
                          WHERE c.archived = FALSE AND u.role = 'STUDENT' AND u.active = TRUE
                          ORDER BY u.username ASC, c.name ASC
                          """
                        : classIdFilter != null
                        ? """
                          SELECT u.id, u.username, c.name AS class_name
                          FROM class_members cm
                          JOIN classes c ON c.id = cm.class_id
                          JOIN users u ON u.id = cm.student_id
                          WHERE cm.class_id = ? AND u.role = 'STUDENT' AND u.active = TRUE
                          ORDER BY u.username ASC
                          """
                        : """
                          SELECT u.id, u.username, c.name AS class_name
                          FROM class_members cm
                          JOIN classes c ON c.id = cm.class_id
                          JOIN users u ON u.id = cm.student_id
                          WHERE c.teacher_id = ? AND c.archived = FALSE AND u.role = 'STUDENT' AND u.active = TRUE
                          ORDER BY u.username ASC, c.name ASC
                          """;
                try (PreparedStatement ps = conn.prepareStatement(studentSql)) {
                    if (classIdFilter != null) {
                        ps.setLong(1, classIdFilter);
                    } else if (!isAdmin) {
                        ps.setLong(1, actorId);
                    }
                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            long sid = rs.getLong("id");
                            studentNames.putIfAbsent(sid, rs.getString("username"));
                            studentClassNames.computeIfAbsent(sid, k -> new LinkedHashSet<>()).add(rs.getString("class_name"));
                        }
                    }
                }
            }

            // 4. Load solved & attempted status per (student, problem), excluding INVALIDATED submissions
            Map<Long, Set<Long>> solvedByStudent = new HashMap<>();
            Map<Long, Set<Long>> attemptedByStudent = new HashMap<>();
            if (!studentNames.isEmpty() && !allProblems.isEmpty()) {
                try (PreparedStatement ps = conn.prepareStatement("""
                        SELECT s.user_id,
                               s.problem_id,
                               BOOL_OR(s.verdict = 'AC' AND s.review_status <> 'INVALIDATED') AS is_solved
                        FROM submissions s
                        GROUP BY s.user_id, s.problem_id
                        """);
                     ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        long uid = rs.getLong("user_id");
                        if (!studentNames.containsKey(uid)) continue;
                        long pid = rs.getLong("problem_id");
                        attemptedByStudent.computeIfAbsent(uid, k -> new LinkedHashSet<>()).add(pid);
                        if (rs.getBoolean("is_solved")) {
                            solvedByStudent.computeIfAbsent(uid, k -> new LinkedHashSet<>()).add(pid);
                        }
                    }
                }
                // Include canonical solved progress rows (synchronized on INVALIDATE/CLEAR)
                try (PreparedStatement ps = conn.prepareStatement("""
                        SELECT user_id, problem_id
                        FROM user_problem_progress
                        WHERE status = 'SOLVED'
                        """);
                     ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        long uid = rs.getLong("user_id");
                        if (!studentNames.containsKey(uid)) continue;
                        long pid = rs.getLong("problem_id");
                        solvedByStudent.computeIfAbsent(uid, k -> new LinkedHashSet<>()).add(pid);
                        attemptedByStudent.computeIfAbsent(uid, k -> new LinkedHashSet<>()).add(pid);
                    }
                }
            }

            // 5. Compute chapter summaries across allProblems before chapter filtering
            Map<String, List<TeacherProgressResponse.ProgressProblem>> byChapter = new LinkedHashMap<>();
            for (var p : allProblems) {
                byChapter.computeIfAbsent(p.chapter(), k -> new ArrayList<>()).add(p);
            }
            List<TeacherProgressResponse.ChapterSummary> chapterSummaries = new ArrayList<>();
            int studentCount = studentNames.size();
            for (var entry : byChapter.entrySet()) {
                int pCount = entry.getValue().size();
                int totalCells = pCount * studentCount;
                int solvedCells = 0;
                for (Long sid : studentNames.keySet()) {
                    Set<Long> solvedSet = solvedByStudent.getOrDefault(sid, Set.of());
                    for (var p : entry.getValue()) {
                        if (solvedSet.contains(p.id())) {
                            solvedCells++;
                        }
                    }
                }
                double rate = totalCells > 0 ? Math.round((solvedCells * 1000.0) / totalCells) / 10.0 : 0.0;
                chapterSummaries.add(new TeacherProgressResponse.ChapterSummary(
                        entry.getKey(),
                        pCount,
                        solvedCells,
                        totalCells,
                        rate
                ));
            }

            // Filter visible problems by requested chapter if set
            String normalizedChapter = (chapterFilter != null && !chapterFilter.isBlank()) ? chapterFilter.trim() : null;
            List<TeacherProgressResponse.ProgressProblem> visibleProblems = normalizedChapter == null
                    ? allProblems
                    : allProblems.stream().filter(p -> p.chapter().equalsIgnoreCase(normalizedChapter)).toList();

            // 6. Build Student rows
            List<TeacherProgressResponse.StudentProgressRow> studentRows = new ArrayList<>();
            for (var entry : studentNames.entrySet()) {
                long sid = entry.getKey();
                Set<Long> solvedSet = solvedByStudent.getOrDefault(sid, Set.of());
                Set<Long> attemptedSet = attemptedByStudent.getOrDefault(sid, Set.of());
                Map<Long, String> cells = new LinkedHashMap<>();
                int solvedCount = 0;
                int attemptedCount = 0;
                for (var p : visibleProblems) {
                    if (solvedSet.contains(p.id())) {
                        cells.put(p.id(), "SOLVED");
                        solvedCount++;
                    } else if (attemptedSet.contains(p.id())) {
                        cells.put(p.id(), "ATTEMPTED");
                        attemptedCount++;
                    } else {
                        cells.put(p.id(), "UNTOUCHED");
                    }
                }
                studentRows.add(new TeacherProgressResponse.StudentProgressRow(
                        sid,
                        entry.getValue(),
                        new ArrayList<>(studentClassNames.getOrDefault(sid, Set.of())),
                        solvedCount,
                        attemptedCount,
                        visibleProblems.size(),
                        cells
                ));
            }
            studentRows.sort(Comparator.comparingInt(TeacherProgressResponse.StudentProgressRow::solvedCount)
                    .reversed()
                    .thenComparing(TeacherProgressResponse.StudentProgressRow::username, String.CASE_INSENSITIVE_ORDER));

            return new TeacherProgressResponse(classes, chapterSummaries, visibleProblems, studentRows);
        } catch (SQLException e) {
            throw new ServiceException(Response.Status.INTERNAL_SERVER_ERROR, "Database error while loading chapter progress matrix");
        }
    }

    private static String resolveChapterName(List<String> tags) {
        for (String t : tags) {
            if (t.toLowerCase().startsWith("chapitre") || t.toLowerCase().startsWith("chapter")) {
                return t;
            }
        }
        return tags.isEmpty() ? "General" : tags.get(0);
    }

    private static AttemptSignalDto mapSignal(ResultSet rs, int focusThresholdSeconds) throws SQLException {
        int awayMs = rs.getInt("away_ms");
        int awayCount = rs.getInt("away_count");
        int pasted = rs.getInt("pasted_chars");
        int typed = rs.getInt("typed_chars");
        boolean locked = rs.getBoolean("locked");
        boolean flagged = IntegrityService.shouldFlag(awayMs, pasted, typed, focusThresholdSeconds);
        return new AttemptSignalDto(
                rs.getLong("user_id"),
                rs.getLong("problem_id"),
                awayMs,
                awayCount,
                pasted,
                typed,
                locked,
                flagged
        );
    }
}
