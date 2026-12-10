package com.codearena.judge;

import java.util.List;

final class VerdictMapper {
    private VerdictMapper() {
    }

    static Verdict forTest(int exitCode, String actual, String expected, boolean truncated) {
        if (exitCode == 124) {
            return Verdict.TLE;
        }
        if (exitCode != 0) {
            return Verdict.RE;
        }
        if (truncated || !OutputComparator.matches(actual, expected)) {
            return Verdict.WA;
        }
        return Verdict.AC;
    }

    static JudgeResult summarize(List<TestOutcome> tests) {
        int passed = 0;
        int maxRuntime = 0;
        Verdict finalVerdict = Verdict.AC;
        for (TestOutcome test : tests) {
            if (test.verdict() == Verdict.AC) {
                passed++;
            } else if (finalVerdict == Verdict.AC) {
                finalVerdict = test.verdict();
            }
            maxRuntime = Math.max(maxRuntime, test.runtimeMs());
        }
        return new JudgeResult(finalVerdict, passed, tests.size(), maxRuntime, "", List.copyOf(tests));
    }
}
