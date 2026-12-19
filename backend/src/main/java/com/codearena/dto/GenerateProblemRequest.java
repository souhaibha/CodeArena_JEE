package com.codearena.dto;

import com.codearena.model.Difficulty;

public record GenerateProblemRequest(
        String chapter,
        Difficulty difficulty,
        String idea
) {
}
