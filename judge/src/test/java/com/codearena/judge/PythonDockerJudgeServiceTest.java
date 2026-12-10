package com.codearena.judge;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PythonDockerJudgeServiceTest {
    private final JudgeService service = new DockerJudgeService();

    @Test
    void acceptsPythonOutputAndRunsTestsInPositionOrder() {
        var result = judge("""
                import sys
                print(sys.stdin.readline().strip())
                """,
                new TestCaseData(20, 2, "second", "second"),
                new TestCaseData(10, 1, "first", "first"));

        assertEquals(Verdict.AC, result.verdict());
        assertEquals(2, result.passed());
        assertEquals(List.of(10L, 20L), result.tests().stream().map(TestOutcome::testCaseId).toList());
    }

    @Test
    void reportsWrongAnswerAndRuntimeError() {
        var result = judge("""
                import sys
                value = sys.stdin.readline().strip()
                if value == "error":
                    raise RuntimeError("submission failure")
                print("actual")
                """,
                new TestCaseData(1, 1, "wrong", "expected"),
                new TestCaseData(2, 2, "error", ""));

        assertEquals(Verdict.WA, result.verdict());
        assertEquals(List.of(Verdict.WA, Verdict.RE),
                result.tests().stream().map(TestOutcome::verdict).toList());
    }

    @Test
    void reportsPythonSyntaxErrorsAsCompilationErrors() {
        var result = judge("def main(:\n    pass\n", testCase(""));

        assertEquals(Verdict.CE, result.verdict());
        assertEquals(0, result.passed());
        assertTrue(result.compileOutput().contains("SyntaxError"));
    }

    @Test
    void timesOutBoundedSleep() {
        var result = service.judge(new JudgeRequest(
                "python",
                "import time\ntime.sleep(2)\n",
                List.of(testCase("")),
                100,
                256));

        assertEquals(Verdict.TLE, result.verdict());
        assertEquals(Verdict.TLE, result.tests().getFirst().verdict());
    }

    private JudgeResult judge(String source, TestCaseData... tests) {
        return service.judge(new JudgeRequest("python", source, List.of(tests), 2_000, 256));
    }

    private static TestCaseData testCase(String expectedOutput) {
        return new TestCaseData(1, 1, "", expectedOutput);
    }
}
