package com.codearena.service;

import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.Verdict;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class LocalProcessJudgeServiceTest {

    private final LocalProcessJudgeService judge = new LocalProcessJudgeService();

    @Test
    void evaluatesJavaAcceptedWrongAnswerCompileErrorRuntimeErrorAndTimeout() {
        List<TestCaseData> tests = List.of(
                new TestCaseData(1L, 1, "3 5\n", "8"),
                new TestCaseData(2L, 2, "-10 4\n", "-6")
        );

        // AC
        String acCode = """
                import java.util.*;
                public class Main {
                    public static void main(String[] args) {
                        Scanner sc = new Scanner(System.in);
                        System.out.println(sc.nextLong() + sc.nextLong());
                    }
                }
                """;
        JudgeResult ac = judge.judge(new JudgeRequest("java", acCode, tests, 3000, 128));
        assertEquals(Verdict.AC, ac.verdict());
        assertEquals(2, ac.passed());
        assertEquals(2, ac.total());

        // WA
        String waCode = """
                public class Main {
                    public static void main(String[] args) {
                        System.out.println(999);
                    }
                }
                """;
        JudgeResult wa = judge.judge(new JudgeRequest("java", waCode, tests, 3000, 128));
        assertEquals(Verdict.WA, wa.verdict());
        assertEquals(0, wa.passed());

        // CE
        JudgeResult ce = judge.judge(new JudgeRequest("java", "public class Main { broken", tests, 3000, 128));
        assertEquals(Verdict.CE, ce.verdict());
        assertFalse(ce.compileOutput().isBlank());

        // RE
        String reCode = """
                public class Main {
                    public static void main(String[] args) {
                        throw new RuntimeException("boom");
                    }
                }
                """;
        JudgeResult re = judge.judge(new JudgeRequest("java", reCode, List.of(tests.get(0)), 3000, 128));
        assertEquals(Verdict.RE, re.verdict());
        assertTrue(re.tests().get(0).outputExcerpt().contains("boom"));

        // TLE
        String tleCode = """
                public class Main {
                    public static void main(String[] args) throws Exception {
                        Thread.sleep(5000);
                    }
                }
                """;
        JudgeResult tle = judge.judge(new JudgeRequest("java", tleCode, List.of(tests.get(0)), 300, 128));
        assertEquals(Verdict.TLE, tle.verdict());
    }
}
