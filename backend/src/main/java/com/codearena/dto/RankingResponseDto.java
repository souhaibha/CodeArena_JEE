package com.codearena.dto;

import java.util.List;

public record RankingResponseDto(
        List<RankingEntryDto> entries,
        Integer myRank,
        int totalUsers,
        int myPoints,
        int mySolvedCount,
        int page,
        int pageSize,
        int totalPages
) {
    public RankingResponseDto(List<RankingEntryDto> entries, Integer myRank, int totalUsers,
                              int myPoints, int mySolvedCount) {
        this(entries, myRank, totalUsers, myPoints, mySolvedCount, 0, 10,
                Math.max(1, (int) Math.ceil(totalUsers / 10.0)));
    }
}
