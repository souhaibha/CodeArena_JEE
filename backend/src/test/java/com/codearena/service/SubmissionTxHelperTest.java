package com.codearena.service;

import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestOutcome;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.TestCase;
import com.codearena.model.TestResult;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TestCaseRepository;
import com.codearena.repository.TestResultRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubmissionTxHelperTest {

    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private TestCaseRepository testCaseRepository;
    @Mock
    private TestResultRepository testResultRepository;
    @Mock
    private RankingService rankingService;

    private SubmissionTxHelper txHelper;
    private User student;
    private Problem problem;
    private Language javaLang;

    @BeforeEach
    void setUp() {
        txHelper = new SubmissionTxHelper(submissionRepository, testCaseRepository, testResultRepository, rankingService);

        student = new User("student", "student@codearena.edu", "hash", Role.STUDENT);
        student.setId(10L);

        problem = new Problem();
        problem.setId(5L);
        problem.setTimeLimitMs(2000);
        problem.setMemoryLimitMb(256);

        javaLang = new Language("java", "Java 21", "img", "Main.java", "javac Main.java", "java Main", true);
        javaLang.setId(1L);
    }

    @Test
    void markRunningAndLoadSkipsMissingOrAlreadyDoneSubmissions() {
        when(submissionRepository.findByIdWithDetails(1L)).thenReturn(Optional.empty());
        assertTrue(txHelper.markRunningAndLoad(1L).isEmpty());

        Submission done = submission(2L, SubmissionStatus.DONE);
        when(submissionRepository.findByIdWithDetails(2L)).thenReturn(Optional.of(done));
        assertTrue(txHelper.markRunningAndLoad(2L).isEmpty());

        verifyNoInteractions(testResultRepository, testCaseRepository);
    }

    @Test
    void markRunningAndLoadClearsPartialResultsAndTransitionsToRunning() {
        Submission interrupted = submission(3L, SubmissionStatus.RUNNING);
        TestCase tc1 = new TestCase(1, "1 2\n", "3", true);
        tc1.setId(11L);
        TestCase tc2 = new TestCase(2, "5 6\n", "11", false);
        tc2.setId(12L);

        when(submissionRepository.findByIdWithDetails(3L)).thenReturn(Optional.of(interrupted));
        when(testCaseRepository.findByProblemId(5L)).thenReturn(List.of(tc1, tc2));

        var optCtx = txHelper.markRunningAndLoad(3L);

        assertTrue(optCtx.isPresent());
        SubmissionTxHelper.SubmissionJobContext ctx = optCtx.get();
        assertEquals(3L, ctx.submissionId());
        assertEquals("java", ctx.languageCode());
        assertEquals(2000, ctx.timeLimitMs());
        assertEquals(256, ctx.memoryLimitMb());
        assertEquals(2, ctx.tests().size());
        assertEquals(SubmissionStatus.RUNNING, interrupted.getStatus());
        assertEquals(2, interrupted.getTotalCount());

        verify(testResultRepository).deleteBySubmissionId(3L);
        verify(submissionRepository).save(interrupted);
    }

    @Test
    void completeSuccessSavesResultsTruncatesOutputsAndRecordsFirstSolveOnlyOnAC() {
        Submission sub = submission(10L, SubmissionStatus.RUNNING);
        TestCase tc1 = new TestCase(1, "1", "1", true);
        tc1.setId(101L);

        when(submissionRepository.findById(10L)).thenReturn(Optional.of(sub));
        when(testCaseRepository.findByProblemId(5L)).thenReturn(List.of(tc1));

        JudgeResult acResult = new JudgeResult(
                com.codearena.judge.Verdict.AC,
                1,
                1,
                42,
                "C".repeat(4500),
                List.of(new TestOutcome(101L, com.codearena.judge.Verdict.AC, 42, "O".repeat(1500)))
        );

        txHelper.completeSuccess(10L, acResult);

        ArgumentCaptor<TestResult> trCaptor = ArgumentCaptor.forClass(TestResult.class);
        verify(testResultRepository).save(trCaptor.capture());
        assertEquals(1000, trCaptor.getValue().getOutputExcerpt().length());
        assertEquals(Verdict.AC, trCaptor.getValue().getVerdict());

        assertEquals(SubmissionStatus.DONE, sub.getStatus());
        assertEquals(Verdict.AC, sub.getVerdict());
        assertEquals(1, sub.getPassedCount());
        assertEquals(1, sub.getTotalCount());
        assertEquals(42, sub.getRuntimeMs());
        assertEquals(4000, sub.getCompileOutput().length());
        assertNotNull(sub.getFinishedAt());
        verify(rankingService).recordFirstSolve(eq(student), eq(problem), any(LocalDateTime.class));
    }

    @Test
    void completeSuccessDoesNotRecordFirstSolveOnNonAcceptedVerdict() {
        Submission sub = submission(11L, SubmissionStatus.RUNNING);
        TestCase tc1 = new TestCase(1, "1", "1", true);
        tc1.setId(101L);

        when(submissionRepository.findById(11L)).thenReturn(Optional.of(sub));
        when(testCaseRepository.findByProblemId(5L)).thenReturn(List.of(tc1));

        JudgeResult waResult = new JudgeResult(
                com.codearena.judge.Verdict.WA,
                0,
                1,
                30,
                "",
                List.of(new TestOutcome(101L, com.codearena.judge.Verdict.WA, 30, "2"))
        );

        txHelper.completeSuccess(11L, waResult);

        assertEquals(Verdict.WA, sub.getVerdict());
        assertEquals(SubmissionStatus.DONE, sub.getStatus());
        verify(rankingService, never()).recordFirstSolve(any(), any(), any());
    }

    @Test
    void completeInternalErrorMarksSubmissionDoneWithIeAndSafeMessage() {
        Submission sub = submission(12L, SubmissionStatus.RUNNING);
        when(submissionRepository.findById(12L)).thenReturn(Optional.of(sub));

        txHelper.completeInternalError(12L);

        assertEquals(SubmissionStatus.DONE, sub.getStatus());
        assertEquals(Verdict.IE, sub.getVerdict());
        assertEquals(0, sub.getPassedCount());
        assertEquals("Judge unavailable", sub.getCompileOutput());
        assertNotNull(sub.getFinishedAt());
        verify(submissionRepository).save(sub);
    }

    private Submission submission(Long id, SubmissionStatus status) {
        Submission s = new Submission();
        s.setId(id);
        s.setUser(student);
        s.setProblem(problem);
        s.setLanguage(javaLang);
        s.setSourceCode("public class Main {}");
        s.setStatus(status);
        return s;
    }
}
