package com.codearena.service;

import com.codearena.auth.repository.UserRepository;
import com.codearena.dto.AdminStatsDto;
import com.codearena.dto.CreatorStatsDto;
import com.codearena.model.ProblemStatus;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.SubmissionRepository.ProblemSubmissionStats;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@ApplicationScoped
public class StatsService {

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private UserRepository userRepository;

    public StatsService() {
    }

    public StatsService(
            ProblemRepository problemRepository,
            SubmissionRepository submissionRepository,
            UserRepository userRepository
    ) {
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
        this.userRepository = userRepository;
    }

    public CreatorStatsDto getCreatorStats(User creator) {
        List<Long> publishedProblemIds = problemRepository.findPublishedProblemIdsByAuthor(creator.getId());
        Map<Long, ProblemSubmissionStats> problemStats =
                submissionRepository.findProblemSubmissionStats(publishedProblemIds);

        long totalSubmissions = 0;
        double acceptanceTotal = 0;
        long problemsWithSubmissions = 0;
        for (Long problemId : publishedProblemIds) {
            ProblemSubmissionStats stats = problemStats.get(problemId);
            if (stats == null) {
                continue;
            }
            totalSubmissions += stats.submissionCount();
            if (stats.submissionCount() > 0) {
                acceptanceTotal += stats.acceptedCount() * 100.0 / stats.submissionCount();
                problemsWithSubmissions++;
            }
        }

        Double averageAcceptance = problemsWithSubmissions == 0
                ? null
                : acceptanceTotal / problemsWithSubmissions;
        long changesRequested = problemRepository.countByAuthorAndStatus(
                creator.getId(),
                ProblemStatus.CHANGES_REQUESTED
        );
        return new CreatorStatsDto(totalSubmissions, averageAcceptance, changesRequested);
    }

    public AdminStatsDto getAdminStats() {
        LocalDateTime since = LocalDateTime.now().minusHours(24);
        Map<String, Long> verdictCounts = new LinkedHashMap<>();
        submissionRepository.countVerdictsSince(since).forEach(
                (verdict, count) -> verdictCounts.put(verdict.name(), count)
        );
        return new AdminStatsDto(
                problemRepository.countByStatus(ProblemStatus.PENDING),
                userRepository.countAllUsers(),
                userRepository.countBannedUsers(),
                submissionRepository.countCreatedSince(since),
                verdictCounts
        );
    }
}
