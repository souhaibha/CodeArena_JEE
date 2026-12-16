package com.codearena.repository;

import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;

import java.util.List;
import java.util.Optional;

@Stateless
public class ProblemRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<Problem> findById(Long id) {
        return Optional.ofNullable(em.find(Problem.class, id));
    }

    public Optional<Problem> findByIdWithDetails(Long id) {
        List<Problem> results = em.createQuery(
                        "SELECT DISTINCT p FROM Problem p " +
                        "LEFT JOIN FETCH p.author " +
                        "LEFT JOIN FETCH p.tags " +
                        "WHERE p.id = :id", Problem.class)
                .setParameter("id", id)
                .getResultList();
        if (results.isEmpty()) {
            return Optional.empty();
        }
        Problem problem = results.get(0);
        // Initialize ordered testCases within the active persistence context
        problem.getTestCases().size();
        return Optional.of(problem);
    }

    public Optional<Problem> findBySlug(String slug) {
        List<Problem> results = em.createQuery(
                        "SELECT p FROM Problem p WHERE p.slug = :slug", Problem.class)
                .setParameter("slug", slug)
                .setMaxResults(1)
                .getResultList();
        return results.stream().findFirst();
    }

    public boolean existsBySlug(String slug) {
        Long count = em.createQuery(
                        "SELECT COUNT(p) FROM Problem p WHERE p.slug = :slug", Long.class)
                .setParameter("slug", slug)
                .getSingleResult();
        return count != null && count > 0;
    }

    public List<Problem> searchPublished(Difficulty difficulty, String tagName, String query, int page, int size) {
        StringBuilder jpql = new StringBuilder(
                "SELECT DISTINCT p FROM Problem p " +
                "LEFT JOIN FETCH p.author " +
                "LEFT JOIN FETCH p.tags " +
                "WHERE p.status = :status ");
        appendFilters(jpql, difficulty, tagName, query);
        jpql.append(" ORDER BY p.points ASC, p.id ASC");

        TypedQuery<Problem> typedQuery = em.createQuery(jpql.toString(), Problem.class)
                .setParameter("status", ProblemStatus.PUBLISHED);
        bindFilterParameters(typedQuery, difficulty, tagName, query);

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return typedQuery
                .setFirstResult(safePage * safeSize)
                .setMaxResults(safeSize)
                .getResultList();
    }

    public long countPublished(Difficulty difficulty, String tagName, String query) {
        StringBuilder jpql = new StringBuilder(
                "SELECT COUNT(DISTINCT p.id) FROM Problem p WHERE p.status = :status ");
        appendFilters(jpql, difficulty, tagName, query);

        TypedQuery<Long> typedQuery = em.createQuery(jpql.toString(), Long.class)
                .setParameter("status", ProblemStatus.PUBLISHED);
        bindFilterParameters(typedQuery, difficulty, tagName, query);
        Long count = typedQuery.getSingleResult();
        return count == null ? 0L : count;
    }

    public List<Problem> searchAssignedToStudent(Long studentId, Long classId, Difficulty difficulty,
                                                  String tagName, String query, int page, int size) {
        StringBuilder jpql = new StringBuilder("SELECT DISTINCT p FROM Problem p LEFT JOIN FETCH p.author LEFT JOIN FETCH p.tags " +
                "WHERE p.status = :status AND EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.problemId = p.id " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :studentId)");
        if (classId != null) jpql.append(" AND cp.id.classId = :classId");
        jpql.append(")");
        appendFilters(jpql, difficulty, tagName, query);
        jpql.append(" ORDER BY p.points ASC, p.id ASC");
        TypedQuery<Problem> typed = em.createQuery(jpql.toString(), Problem.class)
                .setParameter("status", ProblemStatus.PUBLISHED).setParameter("studentId", studentId);
        if (classId != null) typed.setParameter("classId", classId);
        bindFilterParameters(typed, difficulty, tagName, query);
        return typed.setFirstResult(Math.max(0, page) * Math.max(1, Math.min(size, 50)))
                .setMaxResults(Math.max(1, Math.min(size, 50))).getResultList();
    }

    public long countAssignedToStudent(Long studentId, Long classId, Difficulty difficulty, String tagName, String query) {
        StringBuilder jpql = new StringBuilder("SELECT COUNT(DISTINCT p.id) FROM Problem p WHERE p.status = :status " +
                "AND EXISTS (SELECT cp FROM ClassProblem cp WHERE cp.id.problemId = p.id " +
                "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :studentId)");
        if (classId != null) jpql.append(" AND cp.id.classId = :classId");
        jpql.append(")");
        appendFilters(jpql, difficulty, tagName, query);
        TypedQuery<Long> typed = em.createQuery(jpql.toString(), Long.class)
                .setParameter("status", ProblemStatus.PUBLISHED).setParameter("studentId", studentId);
        if (classId != null) typed.setParameter("classId", classId);
        bindFilterParameters(typed, difficulty, tagName, query);
        Long count = typed.getSingleResult();
        return count == null ? 0 : count;
    }

    private void appendFilters(StringBuilder jpql, Difficulty difficulty, String tagName, String query) {
        if (difficulty != null) {
            jpql.append(" AND p.difficulty = :difficulty");
        }
        if (tagName != null && !tagName.isBlank()) {
            jpql.append(" AND EXISTS (SELECT 1 FROM p.tags t WHERE LOWER(t.name) = LOWER(:tagName))");
        }
        if (query != null && !query.isBlank()) {
            jpql.append(" AND (LOWER(p.title) LIKE :q OR LOWER(p.slug) LIKE :q)");
        }
    }

    private void bindFilterParameters(TypedQuery<?> typedQuery, Difficulty difficulty, String tagName, String query) {
        if (difficulty != null) {
            typedQuery.setParameter("difficulty", difficulty);
        }
        if (tagName != null && !tagName.isBlank()) {
            typedQuery.setParameter("tagName", tagName.trim());
        }
        if (query != null && !query.isBlank()) {
            typedQuery.setParameter("q", "%" + query.trim().toLowerCase() + "%");
        }
    }

    public List<Problem> findByAuthor(Long authorId) {
        List<Problem> problems = em.createQuery(
                        "SELECT DISTINCT p FROM Problem p " +
                        "LEFT JOIN FETCH p.author " +
                        "LEFT JOIN FETCH p.tags " +
                        "WHERE p.author.id = :authorId " +
                        "ORDER BY p.createdAt DESC, p.id DESC", Problem.class)
                .setParameter("authorId", authorId)
                .getResultList();
        problems.forEach(p -> p.getTestCases().size());
        return problems;
    }

    public List<Long> findPublishedProblemIdsByAuthor(Long authorId) {
        return em.createQuery(
                        "SELECT p.id FROM Problem p " +
                        "WHERE p.author.id = :authorId AND p.status = :status",
                        Long.class)
                .setParameter("authorId", authorId)
                .setParameter("status", ProblemStatus.PUBLISHED)
                .getResultList();
    }

    public long countByAuthorAndStatus(Long authorId, ProblemStatus status) {
        Long count = em.createQuery(
                        "SELECT COUNT(p) FROM Problem p " +
                        "WHERE p.author.id = :authorId AND p.status = :status",
                        Long.class)
                .setParameter("authorId", authorId)
                .setParameter("status", status)
                .getSingleResult();
        return count == null ? 0L : count;
    }

    public long countByStatus(ProblemStatus status) {
        Long count = em.createQuery(
                        "SELECT COUNT(p) FROM Problem p WHERE p.status = :status",
                        Long.class)
                .setParameter("status", status)
                .getSingleResult();
        return count == null ? 0L : count;
    }

    public List<Problem> findByStatus(ProblemStatus status) {
        String jpql = "SELECT DISTINCT p FROM Problem p " +
                      "LEFT JOIN FETCH p.author " +
                      "LEFT JOIN FETCH p.tags " +
                      (status != null ? "WHERE p.status = :status " : "") +
                      "ORDER BY p.createdAt DESC, p.id DESC";
        TypedQuery<Problem> query = em.createQuery(jpql, Problem.class);
        if (status != null) {
            query.setParameter("status", status);
        }
        List<Problem> problems = query.getResultList();
        problems.forEach(p -> p.getTestCases().size());
        return problems;
    }

    public long countAll() {
        Long count = em.createQuery("SELECT COUNT(p) FROM Problem p", Long.class)
                .getSingleResult();
        return count == null ? 0L : count;
    }

    public boolean hasSubmissions(Long problemId) {
        Long count = em.createQuery(
                        "SELECT COUNT(s) FROM Submission s WHERE s.problem.id = :problemId", Long.class)
                .setParameter("problemId", problemId)
                .getSingleResult();
        return count != null && count > 0;
    }

    public Problem save(Problem problem) {
        if (problem.getId() == null) {
            em.persist(problem);
            em.flush();
            return problem;
        }
        Problem merged = em.merge(problem);
        em.flush();
        return merged;
    }

    public void delete(Problem problem) {
        Problem managed = em.contains(problem) ? problem : em.merge(problem);
        em.remove(managed);
    }
}
