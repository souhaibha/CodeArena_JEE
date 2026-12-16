package com.codearena.service;

import com.codearena.dto.RankingEntryDto;
import com.codearena.dto.RankingResponseDto;
import com.codearena.model.Problem;
import com.codearena.model.ProgressStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.UserProblemProgress;
import com.codearena.repository.UserProblemProgressRepository;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassProblemRepository;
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

    @Inject
    private ClassService classService;

    @Inject
    private ClassMemberRepository memberRepository;

    @Inject private ClassProblemRepository classProblemRepository;

    public RankingService() {
    }

    public RankingService(UserProblemProgressRepository progressRepository) {
        this.progressRepository = progressRepository;
    }

    public RankingService(UserProblemProgressRepository progressRepository, ClassService classService,
                          ClassMemberRepository memberRepository) {
        this.progressRepository = progressRepository;
        this.classService = classService;
        this.memberRepository = memberRepository;
    }

    public RankingService(UserProblemProgressRepository progressRepository, ClassService classService,
                          ClassMemberRepository memberRepository, ClassProblemRepository classProblemRepository) {
        this(progressRepository, classService, memberRepository);
        this.classProblemRepository = classProblemRepository;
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
        return buildRanking(currentUser, progressRepository.findActiveStudents(),
                progressRepository.findSolvedRowsForActiveStudents(), false, 0, null);
    }

    /** Class scoped ranking; ownership and membership are checked before loading ranking data. */
    public RankingResponseDto getRanking(User currentUser, Long classId) {
        return getRanking(currentUser, classId, 0, null);
    }

    public RankingResponseDto getRanking(User currentUser, Long classId, int page, String query) {
        if (currentUser == null) throw ServiceException.unauthorized("Authentication required");
        if (currentUser.getRole() == Role.ADMIN && classId == null) {
            return buildRanking(currentUser, progressRepository.findActiveStudents(),
                    progressRepository.findSolvedRowsForActiveStudents(), true, page, query);
        }
        if (classId == null) throw ServiceException.badRequest("classId is required");
        if (classService == null || memberRepository == null) {
            throw new IllegalStateException("Class ranking authorization is not configured");
        }
        classService.requireClassAccess(currentUser, classId);
        if (currentUser.getRole() != Role.ADMIN && currentUser.getRole() != Role.TEACHER
                && currentUser.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Access denied");
        }
        List<Long> memberIds = memberRepository.findByClassIdWithStudent(classId).stream()
                .map(m -> m.getStudent().getId()).toList();
        if (classProblemRepository == null) throw new IllegalStateException("Class problem assignments are not configured");
        java.util.Set<Long> assignedProblemIds = java.util.Set.copyOf(classProblemRepository.findProblemIdsByClassId(classId));
        java.util.Set<Long> allowed = java.util.Set.copyOf(memberIds);
        List<ActiveStudent> students = progressRepository.findActiveStudents().stream()
                .filter(s -> allowed.contains(s.userId())).toList();
        List<SolvedProblemRow> solvedRows = progressRepository.findSolvedRowsForActiveStudents().stream()
                .filter(s -> allowed.contains(s.userId()) && assignedProblemIds.contains(s.problemId())).toList();
        return buildRanking(currentUser, students, solvedRows, currentUser.getRole() != Role.STUDENT, page, query);
    }

    private RankingResponseDto buildRanking(User currentUser, List<ActiveStudent> students,
                                             List<SolvedProblemRow> solvedRows, boolean fullList,
                                             int requestedPage, String query) {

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

        List<RankingEntryDto> rankedEntries = new ArrayList<>();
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
            if (agg.solvedCount > 0 || fullList) {
                rankedEntries.add(new RankingEntryDto(rank, agg.username, agg.points,
                        agg.solvedCount, agg.lastAcceptedAt));
            }
            if (callerIsRankedStudent && agg.userId.equals(currentUser.getId())) {
                myRank = rank;
                myPoints = agg.points;
                mySolvedCount = agg.solvedCount;
            }
            previous = agg;
        }

        String normalizedQuery = query == null ? "" : query.trim().toLowerCase(java.util.Locale.ROOT);
        List<RankingEntryDto> visible = rankedEntries.stream()
                .filter(e -> normalizedQuery.isEmpty() || e.username().toLowerCase(java.util.Locale.ROOT).contains(normalizedQuery))
                .toList();
        int pageSize = fullList ? 50 : TOP_LIMIT;
        int page = fullList ? Math.max(0, requestedPage) : 0;
        int from = (int) Math.min(visible.size(), (long) page * pageSize);
        List<RankingEntryDto> entries = fullList
                ? visible.subList(from, Math.min(visible.size(), from + pageSize))
                : visible.subList(0, Math.min(TOP_LIMIT, visible.size()));
        int totalPages = fullList ? (int) Math.ceil(visible.size() / 50.0) : 1;
        return new RankingResponseDto(entries, myRank, sorted.size(), myPoints, mySolvedCount,
                page, pageSize, totalPages);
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
