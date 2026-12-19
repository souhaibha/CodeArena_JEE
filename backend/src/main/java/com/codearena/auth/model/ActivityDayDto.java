package com.codearena.auth.model;

public record ActivityDayDto(
        String date,
        int count,
        int acceptedCount
) {
}
