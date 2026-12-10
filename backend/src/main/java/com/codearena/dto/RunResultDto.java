package com.codearena.dto;

import com.codearena.model.Verdict;

import java.util.List;

public record RunResultDto(
        Verdict verdict,
        int passedCount,
        int totalCount,
        int runtimeMs,
        String compileOutput,
        List<TestResultDto> tests
) {
}
