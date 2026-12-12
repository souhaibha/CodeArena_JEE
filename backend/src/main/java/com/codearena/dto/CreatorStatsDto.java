package com.codearena.dto;

public record CreatorStatsDto(
        long totalSubmissions,
        Double averageAcceptance,
        long changesRequested
) {
}
