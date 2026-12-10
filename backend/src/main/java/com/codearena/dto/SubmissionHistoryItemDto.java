package com.codearena.dto;

import com.codearena.model.Difficulty;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.Verdict;

import java.time.LocalDateTime;

public record SubmissionHistoryItemDto(
        Long id,
        Long problemId,
        String problemTitle,
        Difficulty problemDifficulty,
        String languageCode,
        String languageName,
        SubmissionStatus status,
        Verdict verdict,
        int passedCount,
        int totalCount,
        Integer runtimeMs,
        LocalDateTime createdAt
) {
    public static SubmissionHistoryItemDto from(Submission submission) {
        return new SubmissionHistoryItemDto(
                submission.getId(),
                submission.getProblem().getId(),
                submission.getProblem().getTitle(),
                submission.getProblem().getDifficulty(),
                submission.getLanguage().getCode(),
                submission.getLanguage().getName(),
                submission.getStatus(),
                submission.getVerdict(),
                submission.getPassedCount(),
                submission.getTotalCount(),
                submission.getRuntimeMs(),
                submission.getCreatedAt()
        );
    }
}
