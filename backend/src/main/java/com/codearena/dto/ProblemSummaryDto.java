package com.codearena.dto;

import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Tag;

import java.time.LocalDateTime;
import java.util.List;

public record ProblemSummaryDto(
        Long id,
        String title,
        String slug,
        Difficulty difficulty,
        short points,
        ProblemStatus status,
        String authorUsername,
        List<String> tags,
        int timeLimitMs,
        int memoryLimitMb,
        boolean solved,
        Long submissionCount,
        Double acceptanceRate,
        String reviewComment,
        LocalDateTime reviewedAt,
        LocalDateTime submittedAt,
        LocalDateTime createdAt,
        LocalDateTime publishedAt,
        List<ProblemClassDto> classes
) {
    public ProblemSummaryDto(Long id, String title, String slug, Difficulty difficulty, short points,
                             ProblemStatus status, String authorUsername, List<String> tags, int timeLimitMs,
                             int memoryLimitMb, boolean solved, Long submissionCount, Double acceptanceRate,
                             String reviewComment, LocalDateTime reviewedAt, LocalDateTime submittedAt,
                             LocalDateTime createdAt, LocalDateTime publishedAt) {
        this(id, title, slug, difficulty, points, status, authorUsername, tags, timeLimitMs, memoryLimitMb,
                solved, submissionCount, acceptanceRate, reviewComment, reviewedAt, submittedAt, createdAt,
                publishedAt, List.of());
    }
    public static ProblemSummaryDto from(Problem problem, boolean solved) {
        return from(problem, solved, null, null);
    }

    public static ProblemSummaryDto from(
            Problem problem,
            boolean solved,
            Long submissionCount,
            Long acceptedCount
    ) {
        return from(problem, solved, submissionCount, acceptedCount, List.of());
    }

    public static ProblemSummaryDto from(
            Problem problem,
            boolean solved,
            Long submissionCount,
            Long acceptedCount,
            List<ProblemClassDto> classes
    ) {
        List<String> tagNames = problem.getTags().stream()
                .map(Tag::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
        boolean published = problem.getStatus() == ProblemStatus.PUBLISHED;
        Long publishedSubmissionCount = published ? submissionCount : null;
        Double acceptanceRate = published
                && submissionCount != null
                && submissionCount > 0
                && acceptedCount != null
                ? acceptedCount * 100.0 / submissionCount
                : null;
        return new ProblemSummaryDto(
                problem.getId(),
                problem.getTitle(),
                problem.getSlug(),
                problem.getDifficulty(),
                problem.getPoints(),
                problem.getStatus(),
                problem.getAuthor() != null ? problem.getAuthor().getUsername() : null,
                tagNames,
                problem.getTimeLimitMs(),
                problem.getMemoryLimitMb(),
                solved,
                publishedSubmissionCount,
                acceptanceRate,
                problem.getStatus() == ProblemStatus.CHANGES_REQUESTED
                        ? problem.getReviewComment()
                        : null,
                problem.getReviewedAt(),
                problem.getSubmittedAt(),
                problem.getCreatedAt(),
                problem.getPublishedAt(),
                classes
        );
    }
}
