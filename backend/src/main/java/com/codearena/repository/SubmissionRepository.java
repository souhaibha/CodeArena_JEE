package com.codearena.repository;

import com.codearena.model.Language;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.model.Role;
import com.codearena.dto.ClassSubmissionActivityDto;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Stateless
public class SubmissionRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<Submission> findById(Long id) {
        return Optional.ofNullable(em.find(Submission.class, id));
    }

    public Optional<Submission> findByIdWithDetails(Long id) {
        List<Submission> results = em.createQuery(
                        "SELECT s FROM Submission s " +
                        "JOIN FETCH s.user " +
                        "JOIN FETCH s.problem " +
                        "JOIN FETCH s.language " +
                        "WHERE s.id = :id", Submission.class)
                .setParameter("id", id)
                .getResultList();
        if (results.isEmpty()) {
            return Optional.empty();
        }
        Submission submission = results.get(0);
        submission.getTestResults().forEach(tr -> tr.getTestCase().getPosition());
        return Optional.of(submission);
    }

    public List<Submission> findByUser(Long userId, Long problemId, int page, int size) {
        StringBuilder jpql = new StringBuilder(
                "SELECT s FROM Submission s " +
                "JOIN FETCH s.problem " +
                "JOIN FETCH s.language " +
                "WHERE s.user.id = :userId " +
                "AND EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.problemId = s.problem.id " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :userId)) ");
        if (problemId != null) {
            jpql.append("AND s.problem.id = :problemId ");
        }
        jpql.append("ORDER BY s.createdAt DESC, s.id DESC");

        TypedQuery<Submission> query = em.createQuery(jpql.toString(), Submission.class)
                .setParameter("userId", userId);
        if (problemId != null) {
            query.setParameter("problemId", problemId);
        }

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return query
                .setFirstResult(safePage * safeSize)
                .setMaxResults(safeSize)
                .getResultList();
    }

    public long countByUser(Long userId, Long problemId) {
        StringBuilder jpql = new StringBuilder(
                "SELECT COUNT(s) FROM Submission s WHERE s.user.id = :userId " +
                "AND EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.problemId = s.problem.id " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :userId)) ");
        if (problemId != null) {
            jpql.append("AND s.problem.id = :problemId");
        }
        TypedQuery<Long> query = em.createQuery(jpql.toString(), Long.class)
                .setParameter("userId", userId);
        if (problemId != null) {
            query.setParameter("problemId", problemId);
        }
        Long count = query.getSingleResult();
        return count == null ? 0L : count;
    }

    public List<Long> findUnfinishedIds() {
        return em.createQuery(
                        "SELECT s.id FROM Submission s WHERE s.status <> :done ORDER BY s.createdAt ASC",
                        Long.class)
                .setParameter("done", SubmissionStatus.DONE)
                .getResultList();
    }

    public Set<Long> findSolvedProblemIdsByUser(Long userId) {
        if (userId == null) {
            return Set.of();
        }
        List<Long> ids = em.createQuery(
                        "SELECT DISTINCT s.problem.id FROM Submission s " +
                        "WHERE s.user.id = :userId AND s.verdict = :ac", Long.class)
                .setParameter("userId", userId)
                .setParameter("ac", Verdict.AC)
                .getResultList();
        return new HashSet<>(ids);
    }

    public Map<Long, ProblemSubmissionStats> findProblemSubmissionStats(List<Long> problemIds) {
        if (problemIds == null || problemIds.isEmpty()) {
            return Map.of();
        }
        List<Object[]> rows = em.createQuery(
                        "SELECT s.problem.id, s.verdict, COUNT(s) FROM Submission s " +
                        "WHERE s.problem.id IN :problemIds " +
                        "GROUP BY s.problem.id, s.verdict",
                        Object[].class)
                .setParameter("problemIds", problemIds)
                .getResultList();
        Map<Long, long[]> totals = new HashMap<>();
        for (Object[] row : rows) {
            Long problemId = (Long) row[0];
            long[] counts = totals.computeIfAbsent(problemId, ignored -> new long[2]);
            long verdictCount = ((Number) row[2]).longValue();
            counts[0] += verdictCount;
            if (row[1] == Verdict.AC) {
                counts[1] += verdictCount;
            }
        }
        Map<Long, ProblemSubmissionStats> stats = new HashMap<>();
        totals.forEach((problemId, counts) ->
                stats.put(problemId, new ProblemSubmissionStats(counts[0], counts[1])));
        return stats;
    }

    public long countCreatedSince(LocalDateTime since) {
        Long count = em.createQuery(
                        "SELECT COUNT(s) FROM Submission s WHERE s.createdAt >= :since",
                        Long.class)
                .setParameter("since", since)
                .getSingleResult();
        return count == null ? 0L : count;
    }

    public Map<Verdict, Long> countVerdictsSince(LocalDateTime since) {
        List<Object[]> rows = em.createQuery(
                        "SELECT s.verdict, COUNT(s) FROM Submission s " +
                        "WHERE s.createdAt >= :since AND s.verdict IS NOT NULL " +
                        "GROUP BY s.verdict",
                        Object[].class)
                .setParameter("since", since)
                .getResultList();
        Map<Verdict, Long> counts = new HashMap<>();
        for (Object[] row : rows) {
            counts.put((Verdict) row[0], ((Number) row[1]).longValue());
        }
        return counts;
    }

    public Submission save(Submission submission) {
        if (submission.getId() == null) {
            em.persist(submission);
            em.flush();
            return submission;
        }
        Submission merged = em.merge(submission);
        em.flush();
        return merged;
    }

    // Helpers for Language and User lookups without colliding with Person A's UserRepository/LanguageRepository
    public Optional<Language> findLanguageByCode(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        List<Language> list = em.createQuery(
                        "SELECT l FROM Language l WHERE LOWER(l.code) = LOWER(:code)", Language.class)
                .setParameter("code", code.trim())
                .setMaxResults(1)
                .getResultList();
        return list.stream().findFirst();
    }

    public List<Language> findEnabledLanguages() {
        return em.createQuery(
                        "SELECT l FROM Language l WHERE l.enabled = true ORDER BY l.id ASC", Language.class)
                .getResultList();
    }

    public Language saveLanguage(Language language) {
        if (language.getId() == null) {
            em.persist(language);
            em.flush();
            return language;
        }
        return em.merge(language);
    }

    public Optional<User> findUserById(Long id) {
        if (id == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(em.find(User.class, id));
    }

    public Optional<User> findUserByUsername(String username) {
        if (username == null || username.isBlank()) {
            return Optional.empty();
        }
        List<User> list = em.createQuery(
                        "SELECT u FROM User u WHERE LOWER(u.username) = LOWER(:username)", User.class)
                .setParameter("username", username.trim())
                .setMaxResults(1)
                .getResultList();
        return list.stream().findFirst();
    }

    public List<User> searchStudents(String query, Long classId, int page, int size) {
        String normalized = query == null || query.isBlank() ? null : "%" + query.trim().toLowerCase(java.util.Locale.ROOT) + "%";
        String jpql = "SELECT u FROM User u WHERE u.role = :role " +
                "AND (:query IS NULL OR LOWER(u.username) LIKE :query OR LOWER(u.email) LIKE :query) " +
                "AND (:classId IS NULL OR EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.studentId = u.id AND cm.id.classId = :classId)) " +
                "ORDER BY LOWER(u.username), u.id";
        return em.createQuery(jpql, User.class).setParameter("role", Role.STUDENT).setParameter("query", normalized)
                .setParameter("classId", classId).setFirstResult(Math.max(0, page) * size).setMaxResults(size).getResultList();
    }

    public long countStudents(String query, Long classId) {
        String normalized = query == null || query.isBlank() ? null : "%" + query.trim().toLowerCase(java.util.Locale.ROOT) + "%";
        String jpql = "SELECT COUNT(u) FROM User u WHERE u.role = :role " +
                "AND (:query IS NULL OR LOWER(u.username) LIKE :query OR LOWER(u.email) LIKE :query) " +
                "AND (:classId IS NULL OR EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.studentId = u.id AND cm.id.classId = :classId))";
        Long count = em.createQuery(jpql, Long.class).setParameter("role", Role.STUDENT).setParameter("query", normalized)
                .setParameter("classId", classId).getSingleResult();
        return count == null ? 0 : count;
    }

    public List<ClassSubmissionActivityDto> findClassActivity(Long classId, Long problemId, Long studentId,
                                                               Verdict verdict, int page, int size) {
        StringBuilder jpql = new StringBuilder("SELECT new com.codearena.dto.ClassSubmissionActivityDto(" +
                "s.user.username, s.problem.title, s.language.code, s.verdict, s.passedCount, s.totalCount, s.createdAt) " +
                "FROM Submission s WHERE EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.classId = :classId " +
                "AND cp.id.problemId = s.problem.id) AND EXISTS (SELECT cm FROM ClassMember cm " +
                "WHERE cm.id.classId = :classId AND cm.id.studentId = s.user.id)");
        appendClassActivityFilters(jpql, problemId, studentId, verdict);
        jpql.append(" ORDER BY s.createdAt DESC, s.id DESC");
        var query = em.createQuery(jpql.toString(), ClassSubmissionActivityDto.class).setParameter("classId", classId);
        bindClassActivityFilters(query, problemId, studentId, verdict);
        return query.setFirstResult(Math.max(0, page) * size).setMaxResults(size).getResultList();
    }

    public Map<Long, LocalDateTime> findLatestClassSubmissionAt(Long classId) {
        List<Object[]> rows = em.createQuery("SELECT s.user.id, MAX(s.createdAt) FROM Submission s " +
                "WHERE EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.classId=:classId AND cp.id.problemId=s.problem.id) " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId=:classId AND cm.id.studentId=s.user.id) " +
                "GROUP BY s.user.id", Object[].class).setParameter("classId", classId).getResultList();
        Map<Long, LocalDateTime> latest = new java.util.HashMap<>();
        for (Object[] row : rows) latest.put((Long) row[0], (LocalDateTime) row[1]);
        return latest;
    }

    public long countClassActivity(Long classId, Long problemId, Long studentId, Verdict verdict) {
        StringBuilder jpql = new StringBuilder("SELECT COUNT(s) FROM Submission s WHERE EXISTS " +
                "(SELECT cp FROM ClassProblem cp WHERE cp.id.classId = :classId AND cp.id.problemId = s.problem.id) " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = :classId AND cm.id.studentId = s.user.id)");
        appendClassActivityFilters(jpql, problemId, studentId, verdict);
        var query = em.createQuery(jpql.toString(), Long.class).setParameter("classId", classId);
        bindClassActivityFilters(query, problemId, studentId, verdict);
        Long count = query.getSingleResult();
        return count == null ? 0 : count;
    }

    private static void appendClassActivityFilters(StringBuilder jpql, Long problemId, Long studentId, Verdict verdict) {
        if (problemId != null) jpql.append(" AND s.problem.id = :problemId");
        if (studentId != null) jpql.append(" AND s.user.id = :studentId");
        if (verdict != null) jpql.append(" AND s.verdict = :verdict");
    }

    private static void bindClassActivityFilters(jakarta.persistence.TypedQuery<?> query, Long problemId,
                                                 Long studentId, Verdict verdict) {
        if (problemId != null) query.setParameter("problemId", problemId);
        if (studentId != null) query.setParameter("studentId", studentId);
        if (verdict != null) query.setParameter("verdict", verdict);
    }

    public User saveUser(User user) {
        if (user.getId() == null) {
            em.persist(user);
            em.flush();
            return user;
        }
        return em.merge(user);
    }

    public record ProblemSubmissionStats(long submissionCount, long acceptedCount) {
    }
}
