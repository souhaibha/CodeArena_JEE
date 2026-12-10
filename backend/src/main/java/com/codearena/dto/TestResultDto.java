package com.codearena.dto;

import com.codearena.model.TestCase;
import com.codearena.model.TestResult;
import com.codearena.model.Verdict;

public record TestResultDto(
        int testNumber,
        boolean visible,
        Verdict verdict,
        Integer runtimeMs,
        String input,
        String expectedOutput,
        String actualOutput
) {
    private static final int MAX_EXCERPT_LEN = 1000;

    public static TestResultDto from(TestResult result) {
        TestCase tc = result.getTestCase();
        boolean isVisible = tc.isVisible();
        // Hidden test data MUST NEVER be exposed (Sections 1.4, 3.4, 5.2)
        return new TestResultDto(
                tc.getPosition(),
                isVisible,
                result.getVerdict(),
                result.getRuntimeMs(),
                isVisible ? tc.getInput() : null,
                isVisible ? tc.getExpectedOutput() : null,
                isVisible ? truncate(result.getOutputExcerpt()) : null
        );
    }

    public static TestResultDto fromVisibleRun(TestCase tc, Verdict verdict, int runtimeMs, String outputExcerpt) {
        return new TestResultDto(
                tc.getPosition(),
                true,
                verdict,
                runtimeMs,
                tc.getInput(),
                tc.getExpectedOutput(),
                truncate(outputExcerpt)
        );
    }

    public static String truncate(String s) {
        if (s == null) {
            return null;
        }
        return s.length() <= MAX_EXCERPT_LEN ? s : s.substring(0, MAX_EXCERPT_LEN);
    }
}
