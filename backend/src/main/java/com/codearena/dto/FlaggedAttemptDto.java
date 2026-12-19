package com.codearena.dto;

public record FlaggedAttemptDto(
        long submissionId,
        long studentId,
        String studentUsername,
        String languageCode,
        String verdict,
        int passedCount,
        int totalCount,
        Integer runtimeMs,
        String createdAt,
        String reviewStatus,
        int awayMs,
        int awayCount,
        int pastedChars,
        int typedChars,
        double pasteRatio,
        String sourceCode,
        String flagReason
) {
}
