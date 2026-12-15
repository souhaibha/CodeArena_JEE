package com.codearena.repository;

import com.codearena.model.SchoolClass;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.List;
import java.util.Optional;

@Stateless
public class ClassRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<SchoolClass> findById(Long id) {
        if (id == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(em.find(SchoolClass.class, id));
    }

    public Optional<SchoolClass> findByIdWithDetails(Long id) {
        if (id == null) {
            return Optional.empty();
        }
        List<SchoolClass> results = em.createQuery(
                        "SELECT c FROM SchoolClass c " +
                        "JOIN FETCH c.subject " +
                        "JOIN FETCH c.teacher " +
                        "WHERE c.id = :id",
                        SchoolClass.class)
                .setParameter("id", id)
                .getResultList();
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    public Optional<SchoolClass> findByJoinCode(String joinCode) {
        if (joinCode == null || joinCode.isBlank()) {
            return Optional.empty();
        }
        List<SchoolClass> results = em.createQuery(
                        "SELECT c FROM SchoolClass c " +
                        "JOIN FETCH c.subject " +
                        "JOIN FETCH c.teacher " +
                        "WHERE UPPER(c.joinCode) = UPPER(:code)",
                        SchoolClass.class)
                .setParameter("code", joinCode.trim())
                .getResultList();
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    public boolean existsByJoinCode(String joinCode) {
        Long count = em.createQuery(
                        "SELECT COUNT(c) FROM SchoolClass c WHERE UPPER(c.joinCode) = UPPER(:code)",
                        Long.class)
                .setParameter("code", joinCode)
                .getSingleResult();
        return count != null && count > 0;
    }

    public boolean existsByTeacherIdAndNameIgnoreCase(Long teacherId, String name, Long excludeClassId) {
        String jpql = "SELECT COUNT(c) FROM SchoolClass c " +
                "WHERE c.teacher.id = :teacherId AND LOWER(c.name) = LOWER(:name)";
        if (excludeClassId != null) {
            jpql += " AND c.id <> :excludeId";
        }
        var query = em.createQuery(jpql, Long.class)
                .setParameter("teacherId", teacherId)
                .setParameter("name", name.trim());
        if (excludeClassId != null) {
            query.setParameter("excludeId", excludeClassId);
        }
        Long count = query.getSingleResult();
        return count != null && count > 0;
    }

    public List<SchoolClass> findByTeacherId(Long teacherId) {
        return em.createQuery(
                        "SELECT c FROM SchoolClass c " +
                        "JOIN FETCH c.subject " +
                        "JOIN FETCH c.teacher " +
                        "WHERE c.teacher.id = :teacherId " +
                        "ORDER BY c.archived ASC, c.createdAt DESC, c.id DESC",
                        SchoolClass.class)
                .setParameter("teacherId", teacherId)
                .getResultList();
    }

    public List<SchoolClass> findAllWithDetails() {
        return em.createQuery(
                        "SELECT c FROM SchoolClass c " +
                        "JOIN FETCH c.subject " +
                        "JOIN FETCH c.teacher " +
                        "ORDER BY c.archived ASC, c.createdAt DESC, c.id DESC",
                        SchoolClass.class)
                .getResultList();
    }

    public List<SchoolClass> findByStudentId(Long studentId) {
        return em.createQuery(
                        "SELECT cm.schoolClass FROM ClassMember cm " +
                        "JOIN FETCH cm.schoolClass.subject " +
                        "JOIN FETCH cm.schoolClass.teacher " +
                        "WHERE cm.student.id = :studentId " +
                        "ORDER BY cm.schoolClass.archived ASC, cm.joinedAt DESC",
                        SchoolClass.class)
                .setParameter("studentId", studentId)
                .getResultList();
    }

    public SchoolClass save(SchoolClass schoolClass) {
        if (schoolClass.getId() == null) {
            em.persist(schoolClass);
            return schoolClass;
        }
        return em.merge(schoolClass);
    }
}
