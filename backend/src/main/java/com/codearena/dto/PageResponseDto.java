package com.codearena.dto;

import java.util.List;

public record PageResponseDto<T>(
        List<T> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
    public static <T> PageResponseDto<T> of(List<T> items, int page, int size, long totalElements) {
        int safeSize = Math.max(1, size);
        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        return new PageResponseDto<>(items, Math.max(0, page), safeSize, totalElements, totalPages);
    }
}
