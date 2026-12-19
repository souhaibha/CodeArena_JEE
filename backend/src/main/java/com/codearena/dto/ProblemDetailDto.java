package com.codearena.dto;

import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record ProblemDetailDto(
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
        List<SampleTestCaseDto> sampleTests,
        int totalTestsCount,
        boolean solved,
        LocalDateTime createdAt,
        LocalDateTime publishedAt,
        String starterCode,
        int focusThresholdSeconds,
        boolean strictLockMode
) {
    public static ProblemDetailDto fromPublic(Problem problem, boolean solved) {
        List<String> tagNames = problem.getTags().stream()
                .map(Tag::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
        // Strictly filter hidden test cases in the DTO layer (Business rule 1.4 & Security 3.4)
        List<SampleTestCaseDto> visibleSamples = problem.getTestCases().stream()
                .filter(TestCase::isVisible)
                .sorted(Comparator.comparingInt(TestCase::getPosition))
                .map(SampleTestCaseDto::fromVisible)
                .toList();
        return new ProblemDetailDto(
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
                visibleSamples,
                problem.getTestCases().size(),
                solved,
                problem.getCreatedAt(),
                problem.getPublishedAt(),
                problem.getStarterCode(),
                problem.getFocusThresholdSeconds(),
                problem.isStrictLockMode()
        );
    }
}
