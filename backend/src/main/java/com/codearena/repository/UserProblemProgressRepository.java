package com.codearena.repository;

import com.codearena.model.ProgressStatus;
import com.codearena.model.Role;
import com.codearena.model.UserProblemProgress;
import com.codearena.model.UserProblemProgressId;
import jakarta.ejb.Stateless;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Stateless
public class UserProblemProgressRepository {

    public record ActiveStudent(Long userId, String username) {
    }

    public record SolvedProblemRow(Long userId, int points, LocalDateTime solvedAt) {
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
                        "upp.user.id, CAST(upp.problem.points AS int), upp.solvedAt) " +
                        "FROM UserProblemProgress upp " +
                        "WHERE upp.status = :solved AND upp.user.role = :role AND upp.user.active = true",
                        SolvedProblemRow.class)
                .setParameter("solved", ProgressStatus.SOLVED)
                .setParameter("role", Role.STUDENT)
                .getResultList();
    }
}
