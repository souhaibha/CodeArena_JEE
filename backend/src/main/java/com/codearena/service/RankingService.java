package com.codearena.service;

import com.codearena.model.Problem;
import com.codearena.model.ProgressStatus;
import com.codearena.model.User;
import com.codearena.model.UserProblemProgress;
import com.codearena.repository.UserProblemProgressRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.time.LocalDateTime;
import java.util.Optional;

@ApplicationScoped
public class RankingService {

    @Inject
    private UserProblemProgressRepository progressRepository;

    /**
     * Records a user's first accepted (AC) submission for a problem.
     * Idempotent: subsequent AC or non-AC submissions never overwrite solved_at or status.
     */
    public void recordFirstSolve(User user, Problem problem, LocalDateTime solvedAt) {
        if (user == null || user.getId() == null || problem == null || problem.getId() == null) {
            return;
        }
        Optional<UserProblemProgress> existing = progressRepository.findByUserIdAndProblemId(user.getId(), problem.getId());
        LocalDateTime effectiveSolvedAt = solvedAt != null ? solvedAt : LocalDateTime.now();
        if (existing.isPresent()) {
            UserProblemProgress progress = existing.get();
            if (progress.getStatus() == ProgressStatus.SOLVED) {
                return;
            }
            progress.setStatus(ProgressStatus.SOLVED);
            if (progress.getSolvedAt() == null) {
                progress.setSolvedAt(effectiveSolvedAt);
            }
            progressRepository.save(progress);
            return;
        }
        UserProblemProgress progress = new UserProblemProgress(user, problem, ProgressStatus.SOLVED, effectiveSolvedAt);
        progressRepository.save(progress);
    }
}
