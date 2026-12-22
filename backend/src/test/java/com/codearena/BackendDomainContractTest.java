package com.codearena;

import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ProblemDetailDto;
import com.codearena.dto.SampleTestCaseDto;
import com.codearena.dto.SubmissionDetailDto;
import com.codearena.dto.TestResultDto;
import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestCaseData;
import com.codearena.model.Difficulty;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.TestResult;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.service.BackendJudgeGateway;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class BackendDomainContractTest {

    @Test
    void problemDetailDtoStrictlyFiltersOutHiddenTestCases() {
        User teacher = new User("teacher", "ENSIASD@TEACHER.com", "hash", Role.TEACHER);
        teacher.setId(2L);

        Problem problem = new Problem();
        problem.setId(10L);
        problem.setTitle("Somme de deux entiers");
        problem.setSlug("two-sum-stdin");
        problem.setStatement("Lire a et b, afficher a + b.");
        problem.setDifficulty(Difficulty.MEDIUM);
        problem.setPoints(Difficulty.MEDIUM.getDefaultPoints());
        problem.setStatus(ProblemStatus.PUBLISHED);
        problem.setAuthor(teacher);
        problem.setTags(Set.of(new Tag("Bases")));

        TestCase visibleSample = new TestCase(1, "3 5\n", "8", true);
        visibleSample.setId(101L);
        TestCase secretHidden = new TestCase(2, "999999 1\n", "1000000", false);
        secretHidden.setId(102L);

        problem.addTestCase(visibleSample);
        problem.addTestCase(secretHidden);

        ProblemDetailDto dto = ProblemDetailDto.fromPublic(problem, true);

        assertEquals(2, dto.points());
        assertEquals(2, dto.totalTestsCount());
        assertEquals(1, dto.sampleTests().size(), "Only visible test cases may be exposed");
        assertEquals("3 5\n", dto.sampleTests().get(0).input());
        assertThrows(IllegalArgumentException.class, () -> SampleTestCaseDto.fromVisible(secretHidden));
    }

    @Test
    void submissionDetailDtoHidesInputExpectedAndActualForHiddenTests() {
        User student = new User("student", "ENSIASD@STUDENT.com", "hash", Role.STUDENT);
        student.setId(3L);

        Problem problem = new Problem();
        problem.setId(10L);
        problem.setTitle("Test Problem");
        problem.setSlug("test-problem");

        Language javaLang = new Language("java", "Java 21", "codearena-runner-java:local", "Main.java", "javac Main.java", "java Main", true);
        javaLang.setId(1L);

        TestCase visibleTc = new TestCase(1, "1 2\n", "3", true);
        visibleTc.setId(11L);
        TestCase hiddenTc = new TestCase(2, "SECRET_INPUT", "SECRET_EXPECTED", false);
        hiddenTc.setId(12L);

        Submission submission = new Submission();
        submission.setId(500L);
        submission.setUser(student);
        submission.setProblem(problem);
        submission.setLanguage(javaLang);
        submission.setSourceCode("class Main {}");
        submission.setStatus(SubmissionStatus.DONE);
        submission.setVerdict(Verdict.WA);
        submission.setPassedCount(1);
        submission.setTotalCount(2);

        TestResult r1 = new TestResult(submission, visibleTc, Verdict.AC, 45, "3");
        TestResult r2 = new TestResult(submission, hiddenTc, Verdict.WA, 52, "SECRET_ACTUAL_OUTPUT");
        submission.setTestResults(List.of(r2, r1));

        SubmissionDetailDto detail = SubmissionDetailDto.from(submission);
        assertEquals(2, detail.testResults().size());

        TestResultDto first = detail.testResults().get(0);
        assertEquals(1, first.testNumber());
        assertTrue(first.visible());
        assertEquals("1 2\n", first.input());
        assertEquals("3", first.expectedOutput());
        assertEquals("3", first.actualOutput());

        TestResultDto second = detail.testResults().get(1);
        assertEquals(2, second.testNumber());
        assertFalse(second.visible());
        assertEquals(Verdict.WA, second.verdict());
        assertNull(second.input(), "Hidden test input must never leak");
        assertNull(second.expectedOutput(), "Hidden test expected output must never leak");
        assertNull(second.actualOutput(), "Hidden test output excerpt must never leak");
    }

    @Test
    void fakeJudgeModeExecutesAllTestsInOrderAndReturnsAccepted() {
        String previous = System.getProperty("codearena.judge.mode");
        System.setProperty("codearena.judge.mode", "fake");
        try {
            BackendJudgeGateway gateway = new BackendJudgeGateway();
            JudgeRequest request = new JudgeRequest(
                    "java",
                    "public class Main {}",
                    List.of(
                            new TestCaseData(2L, 2, "10 20", "30"),
                            new TestCaseData(1L, 1, "1 2", "3")
                    ),
                    2000,
                    256
            );
            JudgeResult result = gateway.judge(request);
            assertEquals(com.codearena.judge.Verdict.AC, result.verdict());
            assertEquals(2, result.passed());
            assertEquals(2, result.total());
            assertEquals(1L, result.tests().get(0).testCaseId());
            assertEquals(2L, result.tests().get(1).testCaseId());
        } finally {
            if (previous == null) {
                System.clearProperty("codearena.judge.mode");
            } else {
                System.setProperty("codearena.judge.mode", previous);
            }
        }
    }

    @Test
    void paginationAndDifficultyDefaultsMatchSpecification() {
        assertEquals((short) 1, Difficulty.EASY.getDefaultPoints());
        assertEquals((short) 2, Difficulty.MEDIUM.getDefaultPoints());
        assertEquals((short) 3, Difficulty.HARD.getDefaultPoints());

        PageResponseDto<String> page = PageResponseDto.of(List.of("a", "b"), 0, 10, 12);
        assertEquals(2, page.totalPages());
        assertEquals(12L, page.totalElements());
    }
}
