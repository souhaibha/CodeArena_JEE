package com.codearena.service;

import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.TestCase;
import com.codearena.model.TestResult;
import com.codearena.model.Verdict;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TestCaseRepository;
import com.codearena.repository.TestResultRepository;
import jakarta.ejb.Stateless;
import jakarta.ejb.TransactionAttribute;
import jakarta.ejb.TransactionAttributeType;
import jakarta.inject.Inject;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Stateless
public class SubmissionTxHelper {

    public record SubmissionJobContext(
            Long submissionId,
            String languageCode,
            String sourceCode,
            int timeLimitMs,
            int memoryLimitMb,
            List<TestCaseData> tests
    ) {
    }

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private TestCaseRepository testCaseRepository;

    @Inject
    private TestResultRepository testResultRepository;

    @Inject
    private RankingService rankingService;

    public SubmissionTxHelper() {
    }

    public SubmissionTxHelper(
            SubmissionRepository submissionRepository,
            TestCaseRepository testCaseRepository,
            TestResultRepository testResultRepository,
            RankingService rankingService
    ) {
        this.submissionRepository = submissionRepository;
        this.testCaseRepository = testCaseRepository;
        this.testResultRepository = testResultRepository;
        this.rankingService = rankingService;
    }

    @TransactionAttribute(TransactionAttributeType.REQUIRES_NEW)
    public Optional<SubmissionJobContext> markRunningAndLoad(Long submissionId) {
        Optional<Submission> opt = submissionRepository.findByIdWithDetails(submissionId);
        if (opt.isEmpty()) {
            return Optional.empty();
        }
        Submission submission = opt.get();
        if (submission.getStatus() == SubmissionStatus.DONE) {
            return Optional.empty();
        }

        // Remove any partial test results if resuming an interrupted RUNNING job
        testResultRepository.deleteBySubmissionId(submissionId);

        List<TestCase> testCases = testCaseRepository.findByProblemId(submission.getProblem().getId());
        List<TestCaseData> testData = testCases.stream()
                .map(tc -> new TestCaseData(tc.getId(), tc.getPosition(), tc.getInput(), tc.getExpectedOutput()))
                .toList();

        submission.setStatus(SubmissionStatus.RUNNING);
        submission.setTotalCount(testData.size());
        submissionRepository.save(submission);

        return Optional.of(new SubmissionJobContext(
                submission.getId(),
                submission.getLanguage().getCode(),
                submission.getSourceCode(),
                submission.getProblem().getTimeLimitMs(),
                submission.getProblem().getMemoryLimitMb(),
                testData
        ));
    }

    @TransactionAttribute(TransactionAttributeType.REQUIRES_NEW)
    public void completeSuccess(Long submissionId, JudgeResult result) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new IllegalStateException("Submission disappeared: " + submissionId));

        List<TestCase> testCases = testCaseRepository.findByProblemId(submission.getProblem().getId());
        Map<Long, TestCase> byId = testCases.stream()
                .collect(Collectors.toMap(TestCase::getId, Function.identity()));

        for (TestOutcome outcome : result.tests()) {
            TestCase tc = byId.get(outcome.testCaseId());
            if (tc != null) {
                Verdict mappedVerdict = Verdict.valueOf(outcome.verdict().name());
                String excerpt = outcome.outputExcerpt();
                if (excerpt != null && excerpt.length() > 1000) {
                    excerpt = excerpt.substring(0, 1000);
                }
                TestResult tr = new TestResult(submission, tc, mappedVerdict, outcome.runtimeMs(), excerpt);
                testResultRepository.save(tr);
            }
        }

        Verdict finalVerdict = Verdict.valueOf(result.verdict().name());
        LocalDateTime finishedAt = LocalDateTime.now();
        submission.setVerdict(finalVerdict);
        submission.setPassedCount(result.passed());
        submission.setTotalCount(result.total());
        submission.setRuntimeMs(result.maxRuntimeMs());
        String compileOut = result.compileOutput();
        if (compileOut != null && compileOut.length() > 4000) {
            compileOut = compileOut.substring(0, 4000);
        }
        submission.setCompileOutput(compileOut);
        submission.setFinishedAt(finishedAt);
        submission.setStatus(SubmissionStatus.DONE);
        submissionRepository.save(submission);

        if (finalVerdict == Verdict.AC) {
            rankingService.recordFirstSolve(submission.getUser(), submission.getProblem(), finishedAt);
        }
    }

    @TransactionAttribute(TransactionAttributeType.REQUIRES_NEW)
    public void completeInternalError(Long submissionId) {
        submissionRepository.findById(submissionId).ifPresent(submission -> {
            submission.setVerdict(Verdict.IE);
            submission.setPassedCount(0);
            submission.setCompileOutput("Judge unavailable");
            submission.setFinishedAt(LocalDateTime.now());
            submission.setStatus(SubmissionStatus.DONE);
            submissionRepository.save(submission);
        });
    }
}
