package com.codearena.dto;

import java.util.Map;

public record AdminStatsDto(
        long pending,
        long users,
        long bannedUsers,
        long submissionsLast24h,
        Map<String, Long> verdictCountsLast24h
) {
}
