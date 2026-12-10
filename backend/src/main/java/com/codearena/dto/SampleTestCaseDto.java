package com.codearena.dto;

import com.codearena.model.TestCase;

public record SampleTestCaseDto(
        Long id,
        int position,
        String input,
        String expectedOutput
) {
    public static SampleTestCaseDto fromVisible(TestCase testCase) {
        if (!testCase.isVisible()) {
            throw new IllegalArgumentException("Hidden test case must never be converted to SampleTestCaseDto");
        }
        return new SampleTestCaseDto(
                testCase.getId(),
                testCase.getPosition(),
                testCase.getInput(),
                testCase.getExpectedOutput()
        );
    }
}
