package com.codearena.dto;

import java.time.LocalDateTime;

public record RankingEntryDto(
        int rank,
        String username,
        int points,
        int solvedCount,
        LocalDateTime lastAcceptedAt
) {
}
