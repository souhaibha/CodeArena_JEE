package com.codearena.dto;

import com.codearena.model.Difficulty;

import java.util.List;

public record GenerateProblemRequest(
        String chapter,
        Difficulty difficulty,
        String idea,
        List<CourseSourceDto> sources,
        String feedback,
        String previousDraftSummary
) {
}
