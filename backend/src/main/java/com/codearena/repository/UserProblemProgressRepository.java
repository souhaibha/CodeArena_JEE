package com.codearena.repository;

import com.codearena.model.ProgressStatus;
import com.codearena.model.Role;
import com.codearena.model.UserProblemProgress;
import com.codearena.model.UserProblemProgressId;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Stateless
public class UserProblemProgressRepository {

    public record ActiveStudent(Long userId, String username) {
    }

    public record SolvedProblemRow(Long userId, Long problemId, int points, LocalDateTime solvedAt) {
        public SolvedProblemRow(Long userId, int points, LocalDateTime solvedAt) {
            this(userId, null, points, solvedAt);
        }
    }

    @PersistenceContext(unitName = "codearenaPU")
    private EntityManager em;

    public Optional<UserProblemProgress> findByUserIdAndProblemId(Long userId, Long problemId) {
        if (userId == null || problemId == null) {
            return Optional.empty();
        }
        return Optional.ofNullable(em.find(UserProblemProgress.class, new UserProblemProgressId(userId, problemId)));
    }

    public UserProblemProgress save(UserProblemProgress progress) {
        if (progress.getId() == null && progress.getUser() != null && progress.getProblem() != null) {
            progress.setId(new UserProblemProgressId(progress.getUser().getId(), progress.getProblem().getId()));
        }
        if (em.find(UserProblemProgress.class, progress.getId()) == null) {
            em.persist(progress);
            return progress;
        }
        return em.merge(progress);
    }

    public List<ActiveStudent> findActiveStudents() {
        return em.createQuery(
                        "SELECT new com.codearena.repository.UserProblemProgressRepository$ActiveStudent(u.id, u.username) " +
                        "FROM User u " +
                        "WHERE u.role = :role AND u.active = true",
                        ActiveStudent.class)
                .setParameter("role", Role.STUDENT)
                .getResultList();
    }

    public List<SolvedProblemRow> findSolvedRowsForActiveStudents() {
        return em.createQuery(
                        "SELECT new com.codearena.repository.UserProblemProgressRepository$SolvedProblemRow(" +
                        "upp.user.id, upp.problem.id, CAST(upp.problem.points AS int), upp.solvedAt) " +
                        "FROM UserProblemProgress upp " +
                        "WHERE upp.status = :solved AND upp.user.role = :role AND upp.user.active = true",
                        SolvedProblemRow.class)
                .setParameter("solved", ProgressStatus.SOLVED)
                .setParameter("role", Role.STUDENT)
                .getResultList();
    }

    public Map<Long, Integer> countSolvedByUserIds(List<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        List<Object[]> rows = em.createQuery(
                        "SELECT upp.user.id, COUNT(upp) FROM UserProblemProgress upp " +
                        "WHERE upp.status = :solved AND upp.user.id IN :userIds " +
                        "GROUP BY upp.user.id",
                        Object[].class)
                .setParameter("solved", ProgressStatus.SOLVED)
                .setParameter("userIds", userIds)
                .getResultList();
        Map<Long, Integer> counts = new HashMap<>();
        for (Object[] row : rows) {
            counts.put((Long) row[0], ((Long) row[1]).intValue());
        }
        return counts;
    }
}
