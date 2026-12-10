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
        LocalDateTime createdAt,
        LocalDateTime publishedAt
) {
    public static ProblemSummaryDto from(Problem problem, boolean solved) {
        List<String> tagNames = problem.getTags().stream()
                .map(Tag::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();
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
                problem.getCreatedAt(),
                problem.getPublishedAt()
        );
    }
}
