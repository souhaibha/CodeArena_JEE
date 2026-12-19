package com.codearena.service;

import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.judge.Verdict;
import jakarta.enterprise.concurrent.ManagedExecutorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Semaphore;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubmissionWorkerTest {

    @Mock
    private ManagedExecutorService executorService;
    @Mock
    private SubmissionTxHelper txHelper;
    @Mock
    private BackendJudgeGateway judgeGateway;

    @InjectMocks
    private SubmissionWorker worker;

    @BeforeEach
    void setUp() {
        worker.init();
    }

    @Test
    void enqueueExecutesJudgeAndPersistsSuccessWhileReleasingSemaphorePermit() throws Exception {
        int permitsBefore = availablePermits();
        runSubmittedRunnablesInline();

        var ctx = new SubmissionTxHelper.SubmissionJobContext(
                42L,
                "java",
                "class Main {}",
                2000,
                256,
                List.of(new TestCaseData(1L, 1, "1 2\n", "3"))
        );
        JudgeResult expected = new JudgeResult(
                Verdict.AC, 1, 1, 15, "", List.of(new TestOutcome(1L, Verdict.AC, 15, "3"))
        );
        when(txHelper.markRunningAndLoad(42L)).thenReturn(Optional.of(ctx));
        when(judgeGateway.judge(any(JudgeRequest.class))).thenReturn(expected);

        worker.enqueue(42L);

        verify(txHelper).completeSuccess(42L, expected);
        verify(txHelper, never()).completeInternalError(any());
        assertEquals(permitsBefore, availablePermits(), "Semaphore permit must be released after completion");
    }

    @Test
    void enqueueMarksInternalErrorAndReleasesPermitWhenJudgeThrows() throws Exception {
        int permitsBefore = availablePermits();
        runSubmittedRunnablesInline();

        var ctx = new SubmissionTxHelper.SubmissionJobContext(
                43L,
                "java",
                "class Main {}",
                2000,
                256,
                List.of(new TestCaseData(1L, 1, "1", "1"))
        );
        when(txHelper.markRunningAndLoad(43L)).thenReturn(Optional.of(ctx));
        when(judgeGateway.judge(any(JudgeRequest.class))).thenThrow(new RuntimeException("Docker crashed"));

        worker.enqueue(43L);

        verify(txHelper).completeInternalError(43L);
        verify(txHelper, never()).completeSuccess(any(), any());
        assertEquals(permitsBefore, availablePermits(), "Semaphore permit must be released even on failure");
    }

    @Test
    void enqueueMarksInternalErrorWhenProblemHasNoTestsAndSkipsWhenAlreadyDone() {
        runSubmittedRunnablesInline();

        when(txHelper.markRunningAndLoad(44L)).thenReturn(Optional.empty());
        worker.enqueue(44L);
        verifyNoInteractions(judgeGateway);
        verify(txHelper, never()).completeInternalError(44L);

        var emptyTestsCtx = new SubmissionTxHelper.SubmissionJobContext(45L, "java", "class Main {}", 2000, 256, List.of());
        when(txHelper.markRunningAndLoad(45L)).thenReturn(Optional.of(emptyTestsCtx));
        worker.enqueue(45L);
        verify(txHelper).completeInternalError(45L);
        verifyNoInteractions(judgeGateway);
    }

    @Test
    @SuppressWarnings("unchecked")
    void executeBoundedSyncRunsJudgeAndReleasesPermitOnSuccessAndFailure() throws Exception {
        int permitsBefore = availablePermits();
        when(executorService.submit(any(Callable.class))).thenAnswer(inv -> {
            Callable<JudgeResult> task = inv.getArgument(0);
            try {
                return CompletableFuture.completedFuture(task.call());
            } catch (Exception e) {
                return CompletableFuture.failedFuture(e);
            }
        });

        JudgeRequest req = new JudgeRequest("java", "class Main {}", List.of(new TestCaseData(1L, 1, "1", "1")), 2000, 256);
        JudgeResult ok = new JudgeResult(Verdict.AC, 1, 1, 10, "", List.of());
        when(judgeGateway.judge(req)).thenReturn(ok);

        assertSame(ok, worker.executeBoundedSync(req));
        assertEquals(permitsBefore, availablePermits());

        when(judgeGateway.judge(req)).thenThrow(new RuntimeException("boom"));
        assertThrows(IllegalStateException.class, () -> worker.executeBoundedSync(req));
        assertEquals(permitsBefore, availablePermits(), "Permit must be released when bounded sync task fails");
    }

    private void runSubmittedRunnablesInline() {
        when(executorService.submit(any(Runnable.class))).thenAnswer(inv -> {
            Runnable runnable = inv.getArgument(0);
            runnable.run();
            return CompletableFuture.completedFuture(null);
        });
    }

    private int availablePermits() throws Exception {
        Field gate = SubmissionWorker.class.getDeclaredField("concurrencyGate");
        gate.setAccessible(true);
        return ((Semaphore) gate.get(worker)).availablePermits();
    }
}
