package com.codearena.dto;

import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record CreatorProblemDetailDto(
        Long id,
        String title,
        String slug,
        String statement,
        Difficulty difficulty,
        short points,
        ProblemStatus status,
        int timeLimitMs,
        int memoryLimitMb,
        Long authorId,
        String authorUsername,
        List<String> tags,
        List<TestCaseDto> testCases,
        boolean hasSubmissions,
        LocalDateTime createdAt,
        LocalDateTime publishedAt,
        String reviewComment,
        LocalDateTime reviewedAt,
        LocalDateTime submittedAt,
        String starterCode,
        int focusThresholdSeconds,
        boolean strictLockMode
) {
    public static CreatorProblemDetailDto from(Problem problem, boolean hasSubmissions) {
        List<String> tagNames = problem.getTags().stream()
                .map(Tag::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
        List<TestCaseDto> allTests = problem.getTestCases().stream()
                .sorted(Comparator.comparingInt(TestCase::getPosition))
                .map(TestCaseDto::from)
                .toList();
        return new CreatorProblemDetailDto(
                problem.getId(),
                problem.getTitle(),
                problem.getSlug(),
                problem.getStatement(),
                problem.getDifficulty(),
                problem.getPoints(),
                problem.getStatus(),
                problem.getTimeLimitMs(),
                problem.getMemoryLimitMb(),
                problem.getAuthor() != null ? problem.getAuthor().getId() : null,
                problem.getAuthor() != null ? problem.getAuthor().getUsername() : null,
                tagNames,
                allTests,
                hasSubmissions,
                problem.getCreatedAt(),
                problem.getPublishedAt(),
                problem.getReviewComment(),
                problem.getReviewedAt(),
                problem.getSubmittedAt(),
                problem.getStarterCode(),
                problem.getFocusThresholdSeconds(),
                problem.isStrictLockMode()
        );
    }
}
