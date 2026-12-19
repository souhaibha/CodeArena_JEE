package com.codearena.auth.model;

import java.util.List;

public record ProfileActivityResponse(
        int totalCount,
        int acceptedCount,
        int activeDays,
        int currentStreak,
        int longestStreak,
        List<ActivityDayDto> days
) {
}
