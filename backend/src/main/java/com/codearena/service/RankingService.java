package com.codearena.service;

import com.codearena.dto.RankingEntryDto;
import com.codearena.dto.RankingResponseDto;
import com.codearena.model.Problem;
import com.codearena.model.ProgressStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.UserProblemProgress;
import com.codearena.repository.UserProblemProgressRepository;
import com.codearena.repository.UserProblemProgressRepository.ActiveStudent;
import com.codearena.repository.UserProblemProgressRepository.SolvedProblemRow;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@ApplicationScoped
public class RankingService {

    private static final int TOP_LIMIT = 10;

    @Inject
    private UserProblemProgressRepository progressRepository;

    public RankingService() {
    }

    public RankingService(UserProblemProgressRepository progressRepository) {
        this.progressRepository = progressRepository;
    }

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

    /**
     * Computes the public top-10 leaderboard and the caller's private rank.
     * Only active STUDENT accounts are ranked; emails are never exposed.
     */
    public RankingResponseDto getRanking(User currentUser) {
        List<ActiveStudent> students = progressRepository.findActiveStudents();
        List<SolvedProblemRow> solvedRows = progressRepository.findSolvedRowsForActiveStudents();

        Map<Long, StudentAggregate> aggregates = new HashMap<>();
        for (ActiveStudent student : students) {
            aggregates.put(student.userId(), new StudentAggregate(student.userId(), student.username()));
        }

        for (SolvedProblemRow row : solvedRows) {
            StudentAggregate agg = aggregates.get(row.userId());
            if (agg != null) {
                agg.addSolve(row.points(), row.solvedAt());
            }
        }

        List<StudentAggregate> sorted = new ArrayList<>(aggregates.values());
        sorted.sort(Comparator
                .comparingInt(StudentAggregate::points).reversed()
                .thenComparing(StudentAggregate::lastAcceptedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(StudentAggregate::username, String.CASE_INSENSITIVE_ORDER)
                .thenComparingLong(StudentAggregate::userId));

        List<RankingEntryDto> topEntries = new ArrayList<>();
        Integer myRank = null;
        int myPoints = 0;
        int mySolvedCount = 0;

        boolean callerIsRankedStudent = currentUser != null
                && currentUser.isActive()
                && currentUser.getRole() == Role.STUDENT;

        int rank = 0;
        StudentAggregate previous = null;
        for (int i = 0; i < sorted.size(); i++) {
            StudentAggregate agg = sorted.get(i);
            if (previous == null
                    || agg.points != previous.points
                    || !Objects.equals(agg.lastAcceptedAt, previous.lastAcceptedAt)) {
                rank = i + 1;
            }
            if (agg.solvedCount > 0 && topEntries.size() < TOP_LIMIT) {
                topEntries.add(new RankingEntryDto(
                        rank,
                        agg.username,
                        agg.points,
                        agg.solvedCount,
                        agg.lastAcceptedAt
                ));
            }
            if (callerIsRankedStudent && agg.userId.equals(currentUser.getId())) {
                myRank = rank;
                myPoints = agg.points;
                mySolvedCount = agg.solvedCount;
            }
            previous = agg;
        }

        return new RankingResponseDto(topEntries, myRank, sorted.size(), myPoints, mySolvedCount);
    }

    private static final class StudentAggregate {
        private final Long userId;
        private final String username;
        private int points;
        private int solvedCount;
        private LocalDateTime lastAcceptedAt;

        private StudentAggregate(Long userId, String username) {
            this.userId = userId;
            this.username = username;
        }

        private void addSolve(int problemPoints, LocalDateTime solvedAt) {
            this.points += Math.max(0, problemPoints);
            this.solvedCount += 1;
            if (solvedAt != null && (this.lastAcceptedAt == null || solvedAt.isAfter(this.lastAcceptedAt))) {
                this.lastAcceptedAt = solvedAt;
            }
        }

        private Long userId() {
            return userId;
        }

        private String username() {
            return username;
        }

        private int points() {
            return points;
        }

        private LocalDateTime lastAcceptedAt() {
            return lastAcceptedAt;
        }
    }
}
