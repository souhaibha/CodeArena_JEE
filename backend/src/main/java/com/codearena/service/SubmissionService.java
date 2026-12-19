package com.codearena.service;

import com.codearena.dto.CodeExecutionRequest;
import com.codearena.dto.RunResultDto;
import com.codearena.dto.SubmissionCreateResponseDto;
import com.codearena.dto.SubmissionDetailDto;
import com.codearena.dto.TestResultDto;
import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.transaction.Synchronization;
import jakarta.transaction.TransactionSynchronizationRegistry;
import jakarta.annotation.Resource;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.logging.Level;
import java.util.logging.Logger;
import java.util.stream.Collectors;

@ApplicationScoped
public class SubmissionService {

    private static final Logger LOG = Logger.getLogger(SubmissionService.class.getName());
    private static final int MAX_SOURCE_CODE_LENGTH = 65_536;

    @Inject
    private ProblemRepository problemRepository;

    @Inject private ClassProblemRepository classProblemRepository;

    @Inject
    private TestCaseRepository testCaseRepository;

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private SubmissionWorker submissionWorker;

    @Inject
    private IntegrityService integrityService;

    @Resource
    private TransactionSynchronizationRegistry txSyncRegistry;

    public SubmissionService() {
    }

    public SubmissionService(ProblemRepository problemRepository) {
        this.problemRepository = problemRepository;
    }

    public SubmissionService(ProblemRepository problemRepository, ClassProblemRepository classProblemRepository) {
        this.problemRepository = problemRepository;
        this.classProblemRepository = classProblemRepository;
    }

    public SubmissionService(ProblemRepository problemRepository, ClassProblemRepository classProblemRepository,
                            SubmissionRepository submissionRepository) {
        this(problemRepository, classProblemRepository);
        this.submissionRepository = submissionRepository;
    }

    /**
     * Run visible sample tests only; nothing stored in DB, uses same bounded pool (Section 3.2).
     */
    public RunResultDto runVisibleSamples(Long problemId, CodeExecutionRequest req, User currentUser) {
        validateSourceCodeSize(req.getSourceCode());
        SampleRunContext ctx = loadSampleRunContext(problemId, req.getLanguageCode(), currentUser);

        if (ctx.visibleTests().isEmpty()) {
            throw ServiceException.badRequest("This problem has no visible sample tests to run");
        }

        List<TestCaseData> testData = ctx.visibleTests().stream()
                .map(tc -> new TestCaseData(tc.getId(), tc.getPosition(), tc.getInput(), tc.getExpectedOutput()))
                .toList();
        Map<Long, TestCase> byId = ctx.visibleTests().stream()
                .collect(Collectors.toMap(TestCase::getId, Function.identity()));

        try {
            JudgeRequest judgeRequest = new JudgeRequest(
                    ctx.language().getCode(),
                    req.getSourceCode(),
                    testData,
                    ctx.problem().getTimeLimitMs(),
                    ctx.problem().getMemoryLimitMb()
            );
            JudgeResult result = submissionWorker.executeBoundedSync(judgeRequest);

            List<TestResultDto> testDtos = result.tests().stream()
                    .map(outcome -> {
                        TestCase tc = byId.get(outcome.testCaseId());
                        return TestResultDto.fromVisibleRun(
                                tc,
                                Verdict.valueOf(outcome.verdict().name()),
                                outcome.runtimeMs(),
                                outcome.outputExcerpt()
                        );
                    })
                    .toList();

            String compileOut = result.compileOutput();
            if (compileOut != null && compileOut.length() > 4000) {
                compileOut = compileOut.substring(0, 4000);
            }
            return new RunResultDto(
                    Verdict.valueOf(result.verdict().name()),
                    result.passed(),
                    result.total(),
                    result.maxRuntimeMs(),
                    compileOut,
                    testDtos
            );
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "Internal judge failure on sample Run for problem " + problemId, e);
            return new RunResultDto(
                    Verdict.IE,
                    0,
                    testData.size(),
                    0,
                    "Judge unavailable",
                    List.of()
            );
        }
    }

    @Transactional
    protected SampleRunContext loadSampleRunContext(Long problemId, String languageCode, User currentUser) {
        Problem problem = findAccessibleProblem(problemId, currentUser);
        Language language = findEnabledLanguage(languageCode);
        List<TestCase> visibleTests = testCaseRepository.findVisibleByProblemId(problem.getId());
        return new SampleRunContext(problem, language, visibleTests);
    }

    private record SampleRunContext(Problem problem, Language language, List<TestCase> visibleTests) {
    }

    /**
     * Save submission as PENDING before judging and enqueue async job after commit (Section 1.4 & 3.2).
     */
    @Transactional
    public SubmissionCreateResponseDto submit(Long problemId, CodeExecutionRequest req, User currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students can submit solutions");
        }
        validateSourceCodeSize(req.getSourceCode());
        Problem problem = findAccessibleProblem(problemId, currentUser);
        if (problem.getStatus() != ProblemStatus.PUBLISHED) {
            throw ServiceException.notFound("Problem not found: " + problemId);
        }
        Language language = findEnabledLanguage(req.getLanguageCode());
        List<TestCase> allTests = testCaseRepository.findByProblemId(problem.getId());
        if (allTests.isEmpty()) {
            throw ServiceException.badRequest("This problem has no test cases configured");
        }

        Submission submission = new Submission();
        submission.setUser(currentUser);
        submission.setProblem(problem);
        submission.setLanguage(language);
        submission.setSourceCode(req.getSourceCode());
        submission.setStatus(SubmissionStatus.PENDING);
        submission.setTotalCount(allTests.size());
        submission.setPassedCount(0);
        if (integrityService != null) {
            submission.setReviewStatus(integrityService.evaluateReviewStatusForSubmission(currentUser.getId(), problem));
        }

        Submission saved = submissionRepository.save(submission);
        Long submissionId = saved.getId();

        // Trigger async worker only AFTER the PENDING transaction commits so worker always finds the row
        txSyncRegistry.registerInterposedSynchronization(new Synchronization() {
            @Override
            public void beforeCompletion() {
            }

            @Override
            public void afterCompletion(int status) {
                if (status == jakarta.transaction.Status.STATUS_COMMITTED) {
                    submissionWorker.enqueue(submissionId);
                }
            }
        });

        return SubmissionCreateResponseDto.from(saved);
    }

    @Transactional
    public SubmissionDetailDto getSubmission(Long submissionId, User currentUser) {
        if (currentUser == null || currentUser.getRole() != Role.STUDENT) {
            throw ServiceException.notFound("Submission not found: " + submissionId);
        }
        Submission submission = submissionRepository.findByIdWithDetails(submissionId)
                .orElseThrow(() -> ServiceException.notFound("Submission not found: " + submissionId));

        boolean isOwner = submission.getUser().getId().equals(currentUser.getId());
        if (!isOwner || !classProblemRepository.isProblemVisibleToStudent(currentUser.getId(), submission.getProblem().getId())) {
            throw ServiceException.notFound("Submission not found: " + submissionId);
        }

        return SubmissionDetailDto.from(submission);
    }

    private Problem findAccessibleProblem(Long problemId, User currentUser) {
        if (currentUser == null) throw ServiceException.unauthorized("Authentication required");
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        boolean author = problem.getAuthor() != null && problem.getAuthor().getId().equals(currentUser.getId());
        if (currentUser.getRole() == Role.ADMIN) return problem;
        if (currentUser.getRole() == Role.TEACHER) {
            if (author) return problem;
            throw ServiceException.notFound("Problem not found: " + problemId);
        }
        if (problem.getStatus() != ProblemStatus.PUBLISHED
                || !classProblemRepository.isProblemVisibleToStudent(currentUser.getId(), problemId))
            throw ServiceException.notFound("Problem not found: " + problemId);
        return problem;
    }

    private Language findEnabledLanguage(String code) {
        Language language = submissionRepository.findLanguageByCode(code)
                .orElseThrow(() -> ServiceException.badRequest("Unsupported language: " + code));
        if (!language.isEnabled()) {
            throw ServiceException.badRequest("Language is currently disabled: " + code);
        }
        return language;
    }

    private void validateSourceCodeSize(String sourceCode) {
        if (sourceCode == null || sourceCode.isBlank()) {
            throw ServiceException.badRequest("Source code cannot be empty");
        }
        if (sourceCode.length() > MAX_SOURCE_CODE_LENGTH) {
            throw ServiceException.badRequest("Source code exceeds 64 KB limit");
        }
    }
}
