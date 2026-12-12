package com.codearena.dto;

import java.util.List;

public record RankingResponseDto(
        List<RankingEntryDto> entries,
        Integer myRank,
        int totalUsers,
        int myPoints,
        int mySolvedCount
) {
}
