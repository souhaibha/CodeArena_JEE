package com.codearena.dto;

import com.codearena.model.Difficulty;

import java.util.List;

public record GeneratedProblemDto(
        String title,
        String statement,
        Difficulty difficulty,
        int timeLimitMs,
        int memoryLimitMb,
        List<String> tags,
        String starterCode,
        String referenceSolution,
        List<TestCaseDto> testCases,
        String source,
        boolean verifiedByJudge
) {
}
