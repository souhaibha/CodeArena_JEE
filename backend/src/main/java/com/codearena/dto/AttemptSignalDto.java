package com.codearena.dto;

public record AttemptSignalDto(
        long userId,
        long problemId,
        int awayMs,
        int awayCount,
        int pastedChars,
        int typedChars,
        boolean locked,
        boolean flaggedThresholdExceeded
) {
}
