package com.codearena.repository;

import com.codearena.model.ClassMember;
import com.codearena.model.ClassMemberId;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Stateless
public class ClassMemberRepository {

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<ClassMember> findByClassIdAndStudentId(Long classId, Long studentId) {
        if (classId == null || studentId == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(em.find(ClassMember.class, new ClassMemberId(classId, studentId)));
    }

    public boolean existsByClassIdAndStudentId(Long classId, Long studentId) {
        if (classId == null || studentId == null) {
            return false;
        }
        Long count = em.createQuery(
                        "SELECT COUNT(cm) FROM ClassMember cm " +
                        "WHERE cm.id.classId = :classId AND cm.id.studentId = :studentId",
                        Long.class)
                .setParameter("classId", classId)
                .setParameter("studentId", studentId)
                .getSingleResult();
        return count != null && count > 0;
    }

    public List<ClassMember> findByClassIdWithStudent(Long classId) {
        return em.createQuery(
                        "SELECT cm FROM ClassMember cm " +
                        "JOIN FETCH cm.student " +
                        "WHERE cm.id.classId = :classId " +
                        "ORDER BY LOWER(cm.student.username) ASC, cm.student.id ASC",
                        ClassMember.class)
                .setParameter("classId", classId)
                .getResultList();
    }

    public long countByClassId(Long classId) {
        Long count = em.createQuery(
                        "SELECT COUNT(cm) FROM ClassMember cm WHERE cm.id.classId = :classId",
                        Long.class)
                .setParameter("classId", classId)
                .getSingleResult();
        return count == null ? 0L : count;
    }

    public List<Object[]> findClassLabelsForStudents(List<Long> studentIds) {
        if (studentIds == null || studentIds.isEmpty()) return List.of();
        return em.createQuery("SELECT cm.id.studentId, c.id, c.name FROM ClassMember cm JOIN cm.schoolClass c " +
                        "WHERE cm.id.studentId IN :studentIds ORDER BY LOWER(c.name), c.id", Object[].class)
                .setParameter("studentIds", studentIds).getResultList();
    }

    public Map<Long, Long> countByClassIds(List<Long> classIds) {
        if (classIds == null || classIds.isEmpty()) {
            return Map.of();
        }
        List<Object[]> rows = em.createQuery(
                        "SELECT cm.id.classId, COUNT(cm) FROM ClassMember cm " +
                        "WHERE cm.id.classId IN :ids GROUP BY cm.id.classId",
                        Object[].class)
                .setParameter("ids", classIds)
                .getResultList();
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put((Long) row[0], (Long) row[1]);
        }
        return map;
    }

    public ClassMember save(ClassMember member) {
        if (member.getId() == null && member.getSchoolClass() != null && member.getStudent() != null) {
            member.setId(new ClassMemberId(member.getSchoolClass().getId(), member.getStudent().getId()));
        }
        if (em.find(ClassMember.class, member.getId()) == null) {
            // The caller and class may have been loaded in a different persistence context.
            // Reattach them as managed references before persisting the membership row.
            member.setSchoolClass(em.getReference(SchoolClass.class, member.getId().getClassId()));
            member.setStudent(em.getReference(User.class, member.getId().getStudentId()));
            em.persist(member);
            return member;
        }
        return em.merge(member);
    }

    public boolean deleteByClassIdAndStudentId(Long classId, Long studentId) {
        if (classId == null || studentId == null) {
            return false;
        }
        int deleted = em.createQuery(
                        "DELETE FROM ClassMember cm " +
                        "WHERE cm.id.classId = :classId AND cm.id.studentId = :studentId")
                .setParameter("classId", classId)
                .setParameter("studentId", studentId)
                .executeUpdate();
        return deleted > 0;
    }
}
