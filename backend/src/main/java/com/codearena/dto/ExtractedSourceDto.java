package com.codearena.dto;

public record ExtractedSourceDto(
        String title,
        String kind,
        String excerpt,
        String content,
        int charCount,
        int pageCount
) {
}
