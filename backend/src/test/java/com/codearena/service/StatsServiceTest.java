package com.codearena.service;

import com.codearena.auth.repository.UserRepository;
import com.codearena.dto.AdminStatsDto;
import com.codearena.dto.CreatorStatsDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.SubmissionRepository.ProblemSubmissionStats;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StatsServiceTest {

    @Test
    void creatorStatsAggregateOnlyPublishedProblemSubmissions() {
        ProblemRepository problems = mock(ProblemRepository.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        UserRepository users = mock(UserRepository.class);
        User creator = new User("teacher", "teacher@codearena.edu", "hash", Role.TEACHER);
        creator.setId(7L);

        when(problems.findPublishedProblemIdsByAuthor(7L)).thenReturn(List.of(1L, 2L, 3L));
        when(submissions.findProblemSubmissionStats(List.of(1L, 2L, 3L))).thenReturn(Map.of(
                1L, new ProblemSubmissionStats(2, 1),
                2L, new ProblemSubmissionStats(4, 3)
        ));
        when(problems.countByAuthorAndStatus(7L, ProblemStatus.CHANGES_REQUESTED)).thenReturn(1L);

        CreatorStatsDto stats = new StatsService(problems, submissions, users).getCreatorStats(creator);

        assertEquals(6, stats.totalSubmissions());
        assertEquals(62.5, stats.averageAcceptance());
        assertEquals(1, stats.changesRequested());
    }

    @Test
    void creatorAverageIsAbsentWhenPublishedProblemsHaveNoSubmissions() {
        ProblemRepository problems = mock(ProblemRepository.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        UserRepository users = mock(UserRepository.class);
        User creator = new User("teacher", "teacher@codearena.edu", "hash", Role.TEACHER);
        creator.setId(7L);

        when(problems.findPublishedProblemIdsByAuthor(7L)).thenReturn(List.of(1L));
        when(submissions.findProblemSubmissionStats(List.of(1L))).thenReturn(Map.of());

        CreatorStatsDto stats = new StatsService(problems, submissions, users).getCreatorStats(creator);

        assertEquals(0, stats.totalSubmissions());
        assertNull(stats.averageAcceptance());
    }

    @Test
    void adminStatsReturnAggregateCountsAndVerdictTotalsForLast24Hours() {
        ProblemRepository problems = mock(ProblemRepository.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        UserRepository users = mock(UserRepository.class);
        when(problems.countByStatus(ProblemStatus.PENDING)).thenReturn(4L);
        when(users.countAllUsers()).thenReturn(25L);
        when(users.countBannedUsers()).thenReturn(2L);
        when(submissions.countCreatedSince(any(LocalDateTime.class))).thenReturn(11L);
        when(submissions.countVerdictsSince(any(LocalDateTime.class))).thenReturn(
                Map.of(Verdict.AC, 6L, Verdict.WA, 3L)
        );

        AdminStatsDto stats = new StatsService(problems, submissions, users).getAdminStats();

        assertEquals(4, stats.pending());
        assertEquals(25, stats.users());
        assertEquals(2, stats.bannedUsers());
        assertEquals(11, stats.submissionsLast24h());
        assertEquals(Map.of("AC", 6L, "WA", 3L), stats.verdictCountsLast24h());
        verify(submissions).countCreatedSince(any(LocalDateTime.class));
    }

    @Test
    void summaryMetricsAreOnlyReturnedForPublishedProblems() {
        Problem published = new Problem();
        published.setStatus(ProblemStatus.PUBLISHED);
        ProblemSummaryDto publishedSummary = ProblemSummaryDto.from(published, false, 4L, 1L);

        Problem changesRequested = new Problem();
        changesRequested.setStatus(ProblemStatus.CHANGES_REQUESTED);
        changesRequested.setReviewComment("Add a boundary test.");
        ProblemSummaryDto privateSummary = ProblemSummaryDto.from(changesRequested, false, 4L, 1L);

        assertEquals(4L, publishedSummary.submissionCount());
        assertEquals(25.0, publishedSummary.acceptanceRate());
        assertNull(privateSummary.submissionCount());
        assertNull(privateSummary.acceptanceRate());
        assertEquals("Add a boundary test.", privateSummary.reviewComment());
    }
}
