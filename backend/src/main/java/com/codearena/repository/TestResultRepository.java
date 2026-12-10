package com.codearena.repository;

import com.codearena.model.TestResult;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;

@Stateless
public class TestResultRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public List<TestResult> findBySubmissionId(Long submissionId) {
        return em.createQuery(
                        "SELECT tr FROM TestResult tr " +
                        "JOIN FETCH tr.testCase tc " +
                        "WHERE tr.submission.id = :submissionId " +
                        "ORDER BY tc.position ASC", TestResult.class)
                .setParameter("submissionId", submissionId)
                .getResultList();
    }

    public void deleteBySubmissionId(Long submissionId) {
        em.createQuery("DELETE FROM TestResult tr WHERE tr.submission.id = :submissionId")
                .setParameter("submissionId", submissionId)
                .executeUpdate();
    }

    public TestResult save(TestResult testResult) {
        if (testResult.getId() == null) {
            em.persist(testResult);
            return testResult;
        }
        return em.merge(testResult);
    }
}
