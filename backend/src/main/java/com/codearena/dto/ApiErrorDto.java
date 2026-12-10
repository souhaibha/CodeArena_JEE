package com.codearena.dto;

import java.util.List;

public record ApiErrorDto(
        int status,
        String error,
        String message,
        List<FieldViolationDto> violations
) {
    public record FieldViolationDto(String field, String message) {
    }

    public static ApiErrorDto of(int status, String error, String message) {
        return new ApiErrorDto(status, error, message, List.of());
    }
}
