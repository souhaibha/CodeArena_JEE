package com.codearena.dto;

public record AttemptSignalRequest(
        int awayMsDelta,
        int awayCountDelta,
        int pastedCharsDelta,
        int typedCharsDelta,
        boolean locked
) {
}
