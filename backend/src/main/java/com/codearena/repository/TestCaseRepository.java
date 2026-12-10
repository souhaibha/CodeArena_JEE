package com.codearena.repository;

import com.codearena.model.TestCase;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;
import java.util.Optional;

@Stateless
public class TestCaseRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<TestCase> findById(Long id) {
        return Optional.ofNullable(em.find(TestCase.class, id));
    }

    public List<TestCase> findByProblemId(Long problemId) {
        return em.createQuery(
                        "SELECT tc FROM TestCase tc WHERE tc.problem.id = :problemId ORDER BY tc.position ASC",
                        TestCase.class)
                .setParameter("problemId", problemId)
                .getResultList();
    }

    public List<TestCase> findVisibleByProblemId(Long problemId) {
        return em.createQuery(
                        "SELECT tc FROM TestCase tc WHERE tc.problem.id = :problemId AND tc.visible = true ORDER BY tc.position ASC",
                        TestCase.class)
                .setParameter("problemId", problemId)
                .getResultList();
    }

    public int nextPosition(Long problemId) {
        Integer maxPos = em.createQuery(
                        "SELECT COALESCE(MAX(tc.position), 0) FROM TestCase tc WHERE tc.problem.id = :problemId",
                        Integer.class)
                .setParameter("problemId", problemId)
                .getSingleResult();
        return (maxPos == null ? 0 : maxPos) + 1;
    }

    public TestCase save(TestCase testCase) {
        if (testCase.getId() == null) {
            em.persist(testCase);
            em.flush();
            return testCase;
        }
        TestCase merged = em.merge(testCase);
        em.flush();
        return merged;
    }

    public void delete(TestCase testCase) {
        TestCase managed = em.contains(testCase) ? testCase : em.merge(testCase);
        em.remove(managed);
        em.flush();
    }
}
