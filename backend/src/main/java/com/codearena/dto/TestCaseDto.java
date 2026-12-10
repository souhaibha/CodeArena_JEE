package com.codearena.dto;

import com.codearena.model.TestCase;

public record TestCaseDto(
        Long id,
        int position,
        String input,
        String expectedOutput,
        boolean visible
) {
    public static TestCaseDto from(TestCase testCase) {
        return new TestCaseDto(
                testCase.getId(),
                testCase.getPosition(),
                testCase.getInput(),
                testCase.getExpectedOutput(),
                testCase.isVisible()
        );
    }
}
