package com.codearena.service;

import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.Resource;
import jakarta.enterprise.concurrent.ManagedExecutorService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Future;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Bounded async worker pool for both Submit and Run.
 * Caps concurrent judge executions at roughly half the available CPU cores
 * unless overridden via CODEARENA_MAX_CONCURRENT_JUDGES.
 */
@ApplicationScoped
public class SubmissionWorker {

    private static final Logger LOG = Logger.getLogger(SubmissionWorker.class.getName());

    @Resource
    private ManagedExecutorService executorService;

    @Inject
    private SubmissionTxHelper txHelper;

    @Inject
    private BackendJudgeGateway judgeGateway;

    private Semaphore concurrencyGate;

    @PostConstruct
    void init() {
        int maxConcurrent = Math.max(1, Runtime.getRuntime().availableProcessors() / 2);
        String configured = System.getenv("CODEARENA_MAX_CONCURRENT_JUDGES");
        if (configured != null && !configured.isBlank()) {
            try {
                int parsed = Integer.parseInt(configured.trim());
                if (parsed >= 1) {
                    maxConcurrent = parsed;
                }
            } catch (NumberFormatException ignored) {
            }
        }
        this.concurrencyGate = new Semaphore(maxConcurrent, true);
        LOG.info("SubmissionWorker initialized with max concurrent judge workers = " + maxConcurrent);
    }

    public void enqueue(Long submissionId) {
        executorService.submit(() -> processSubmission(submissionId));
    }

    public JudgeResult executeBoundedSync(JudgeRequest request) {
        Callable<JudgeResult> task = () -> {
            concurrencyGate.acquire();
            try {
                return judgeGateway.judge(request);
            } finally {
                concurrencyGate.release();
            }
        };
        try {
            Future<JudgeResult> future = executorService.submit(task);
            return future.get(2, TimeUnit.MINUTES);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Judge execution interrupted", e);
        } catch (ExecutionException | TimeoutException e) {
            throw new IllegalStateException("Judge execution failed", e);
        }
    }

    private void processSubmission(Long submissionId) {
        var optContext = txHelper.markRunningAndLoad(submissionId);
        if (optContext.isEmpty()) {
            return;
        }
        SubmissionTxHelper.SubmissionJobContext ctx = optContext.get();
        if (ctx.tests().isEmpty()) {
            LOG.warning("Problem for submission " + submissionId + " has no test cases");
            txHelper.completeInternalError(submissionId);
            return;
        }

        try {
            concurrencyGate.acquire();
            try {
                JudgeRequest request = new JudgeRequest(
                        ctx.languageCode(),
                        ctx.sourceCode(),
                        ctx.tests(),
                        ctx.timeLimitMs(),
                        ctx.memoryLimitMb()
                );
                JudgeResult result = judgeGateway.judge(request);
                txHelper.completeSuccess(submissionId, result);
            } finally {
                concurrencyGate.release();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            LOG.log(Level.WARNING, "SubmissionWorker interrupted while judging submission " + submissionId, e);
            txHelper.completeInternalError(submissionId);
        } catch (Exception e) {
            // Internal errors of the judge are reported as "Judge unavailable", without stack traces
            LOG.log(Level.SEVERE, "Internal judge failure on submission " + submissionId, e);
            txHelper.completeInternalError(submissionId);
        }
    }
}
