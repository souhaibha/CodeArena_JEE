package com.codearena.repository;

import com.codearena.model.ClassProblem;
import com.codearena.model.ClassProblemId;
import com.codearena.model.Problem;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;

@Stateless
public class ClassProblemRepository {
    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public boolean existsByClassIdAndProblemId(Long classId, Long problemId) {
        Long count = em.createQuery("SELECT COUNT(cp) FROM ClassProblem cp WHERE cp.id.classId = :classId AND cp.id.problemId = :problemId", Long.class)
                .setParameter("classId", classId).setParameter("problemId", problemId).getSingleResult();
        return count != null && count > 0;
    }

    public List<ClassProblem> findByClassId(Long classId) {
        return em.createQuery("SELECT cp FROM ClassProblem cp JOIN FETCH cp.problem JOIN FETCH cp.assignedBy WHERE cp.id.classId = :classId ORDER BY cp.problem.title, cp.id.problemId", ClassProblem.class)
                .setParameter("classId", classId).getResultList();
    }

    public List<Long> findProblemIdsByClassId(Long classId) {
        return em.createQuery("SELECT cp.id.problemId FROM ClassProblem cp WHERE cp.id.classId = :classId", Long.class)
                .setParameter("classId", classId).getResultList();
    }

    public long countByClassId(Long classId) {
        Long count = em.createQuery("SELECT COUNT(cp) FROM ClassProblem cp WHERE cp.id.classId = :classId", Long.class)
                .setParameter("classId", classId).getSingleResult();
        return count == null ? 0 : count;
    }

    public boolean isProblemVisibleToStudent(Long studentId, Long problemId) {
        Long count = em.createQuery("SELECT COUNT(cp) FROM ClassProblem cp WHERE cp.id.problemId = :problemId " +
                        "AND EXISTS (SELECT cm FROM ClassMember cm WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :studentId)", Long.class)
                .setParameter("problemId", problemId).setParameter("studentId", studentId).getSingleResult();
        return count != null && count > 0;
    }

    public List<Object[]> findStudentClassLabels(Long studentId, List<Long> problemIds) {
        if (problemIds == null || problemIds.isEmpty()) return List.of();
        return em.createQuery("SELECT cp.id.problemId, cp.schoolClass.id, cp.schoolClass.name FROM ClassProblem cp " +
                        "WHERE cp.id.problemId IN :problemIds AND EXISTS (SELECT cm FROM ClassMember cm " +
                        "WHERE cm.id.classId = cp.id.classId AND cm.id.studentId = :studentId)", Object[].class)
                .setParameter("problemIds", problemIds).setParameter("studentId", studentId).getResultList();
    }

    public ClassProblem save(ClassProblem assignment) {
        if (assignment.getId() == null) assignment.setId(new ClassProblemId(
                assignment.getSchoolClass().getId(), assignment.getProblem().getId()));
        ClassProblemId id = assignment.getId();
        ClassProblem existing = em.find(ClassProblem.class, id);
        if (existing != null) return existing;
        assignment.setSchoolClass(em.getReference(SchoolClass.class, id.getClassId()));
        assignment.setProblem(em.getReference(Problem.class, id.getProblemId()));
        assignment.setAssignedBy(em.getReference(User.class, assignment.getAssignedBy().getId()));
        em.persist(assignment);
        return assignment;
    }

    public boolean deleteByClassIdAndProblemId(Long classId, Long problemId) {
        return em.createQuery("DELETE FROM ClassProblem cp WHERE cp.id.classId = :classId AND cp.id.problemId = :problemId")
                .setParameter("classId", classId).setParameter("problemId", problemId).executeUpdate() > 0;
    }
}
