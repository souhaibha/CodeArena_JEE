package com.codearena.service;

import com.codearena.dto.CreatorProblemDetailDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.ProblemUpsertRequest;
import com.codearena.dto.TestCaseUpsertRequest;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.SubmissionRepository.ProblemSubmissionStats;
import com.codearena.repository.TagRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@ApplicationScoped
public class ProblemWorkflowService {

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private TagRepository tagRepository;

    @Inject
    private TestCaseRepository testCaseRepository;

    @Inject
    private SubmissionRepository submissionRepository;

    public ProblemWorkflowService() {
    }

    public ProblemWorkflowService(
            ProblemRepository problemRepository,
            TagRepository tagRepository,
            TestCaseRepository testCaseRepository,
            SubmissionRepository submissionRepository
    ) {
        this.problemRepository = problemRepository;
        this.tagRepository = tagRepository;
        this.testCaseRepository = testCaseRepository;
        this.submissionRepository = submissionRepository;
    }

    @Transactional
    public List<ProblemSummaryDto> listCreatorProblems(User creator) {
        List<Problem> problems = creator.getRole() == Role.ADMIN
                ? problemRepository.findByStatus(null)
                : problemRepository.findByAuthor(creator.getId());
        Map<Long, ProblemSubmissionStats> stats = submissionStatsForPublished(problems);
        return problems.stream()
                .map(p -> summaryWithStats(p, stats))
                .toList();
    }

    @Transactional
    public CreatorProblemDetailDto getCreatorProblem(Long problemId, User actor) {
        Problem problem = requireOwnerOrAdmin(problemId, actor);
        boolean hasSubs = problemRepository.hasSubmissions(problem.getId());
        return CreatorProblemDetailDto.from(problem, hasSubs);
    }

    @Transactional
    public CreatorProblemDetailDto createProblem(ProblemUpsertRequest req, User creator) {
        Problem problem = new Problem();
        problem.setTitle(req.getTitle().trim());
        problem.setSlug(generateUniqueSlug(req.getTitle(), null));
        problem.setStatement(req.getStatement().trim());
        problem.setDifficulty(req.getDifficulty());
        problem.setPoints(req.getDifficulty().getDefaultPoints());
        problem.setStatus(ProblemStatus.DRAFT);
        problem.setTimeLimitMs(req.getTimeLimitMs() != null ? req.getTimeLimitMs() : 2000);
        problem.setMemoryLimitMb(req.getMemoryLimitMb() != null ? req.getMemoryLimitMb() : 256);
        problem.setStarterCode(normalizeStarterCode(req.getStarterCode()));
        problem.setFocusThresholdSeconds(req.getFocusThresholdSeconds() != null ? req.getFocusThresholdSeconds() : 60);
        problem.setStrictLockMode(Boolean.TRUE.equals(req.getStrictLockMode()));
        problem.setAuthor(creator);
        problem.setTags(resolveTags(req.getTags()));

        if (req.getTestCases() != null && !req.getTestCases().isEmpty()) {
            int pos = 1;
            for (TestCaseUpsertRequest tcReq : req.getTestCases()) {
                TestCase tc = new TestCase(
                        pos++,
                        tcReq.getInput(),
                        tcReq.getExpectedOutput(),
                        tcReq.isVisible()
                );
                problem.addTestCase(tc);
            }
        }

        Problem saved = problemRepository.save(problem);
        return CreatorProblemDetailDto.from(saved, false);
    }

    @Transactional
    public CreatorProblemDetailDto updateProblem(Long problemId, ProblemUpsertRequest req, User actor) {
        Problem problem = requireOwnerOrAdmin(problemId, actor);

        if (!problem.getTitle().equals(req.getTitle().trim())) {
            problem.setTitle(req.getTitle().trim());
            problem.setSlug(generateUniqueSlug(req.getTitle(), problem.getId()));
        }
        problem.setStatement(req.getStatement().trim());
        problem.setDifficulty(req.getDifficulty());
        problem.setPoints(req.getDifficulty().getDefaultPoints());
        if (req.getTimeLimitMs() != null) {
            problem.setTimeLimitMs(req.getTimeLimitMs());
        }
        if (req.getMemoryLimitMb() != null) {
            problem.setMemoryLimitMb(req.getMemoryLimitMb());
        }
        problem.setStarterCode(normalizeStarterCode(req.getStarterCode()));
        if (req.getFocusThresholdSeconds() != null) {
            problem.setFocusThresholdSeconds(req.getFocusThresholdSeconds());
        }
        if (req.getStrictLockMode() != null) {
            problem.setStrictLockMode(req.getStrictLockMode());
        }
        problem.setTags(resolveTags(req.getTags()));

        // If the form sends a complete replacement list of test cases (only allowed if no test_results reference them,
        // otherwise update/append gracefully)
        if (req.getTestCases() != null) {
            boolean hasSubs = problemRepository.hasSubmissions(problem.getId());
            if (!hasSubs) {
                problem.getTestCases().clear();
                problemRepository.save(problem);
                int pos = 1;
                for (TestCaseUpsertRequest tcReq : req.getTestCases()) {
                    TestCase tc = new TestCase(
                            pos++,
                            tcReq.getInput(),
                            tcReq.getExpectedOutput(),
                            tcReq.isVisible()
                    );
                    problem.addTestCase(tc);
                }
            } else {
                syncTestCasesPreservingExistingIds(problem, req.getTestCases());
            }
        }

        // If a teacher edits an already-published problem, require re-validation by admin
        if (problem.getStatus() == ProblemStatus.PUBLISHED && actor.getRole() != Role.ADMIN) {
            problem.setStatus(ProblemStatus.PENDING);
        }

        Problem saved = problemRepository.save(problem);
        boolean hasSubs = problemRepository.hasSubmissions(saved.getId());
        return CreatorProblemDetailDto.from(saved, hasSubs);
    }

    private void syncTestCasesPreservingExistingIds(Problem problem, List<TestCaseUpsertRequest> incoming) {
        List<TestCase> existing = problem.getTestCases();
        int common = Math.min(existing.size(), incoming.size());
        for (int i = 0; i < common; i++) {
            TestCase tc = existing.get(i);
            TestCaseUpsertRequest req = incoming.get(i);
            tc.setPosition(i + 1);
            tc.setInput(req.getInput());
            tc.setExpectedOutput(req.getExpectedOutput());
            tc.setVisible(req.isVisible());
            tc.setCategory(req.isVisible() ? "SAMPLE" : "HIDDEN");
        }
        for (int i = common; i < incoming.size(); i++) {
            TestCaseUpsertRequest req = incoming.get(i);
            TestCase tc = new TestCase(i + 1, req.getInput(), req.getExpectedOutput(), req.isVisible());
            problem.addTestCase(tc);
        }
    }

    @Transactional
    public void deleteDraftProblem(Long problemId, User actor) {
        Problem problem = requireOwnerOrAdmin(problemId, actor);
        // Business rule Section 1.4: A problem that has submissions cannot be deleted, only retired
        if (problemRepository.hasSubmissions(problemId)) {
            throw ServiceException.conflict("A problem that has submissions cannot be deleted, only retired");
        }
        problemRepository.delete(problem);
    }

    @Transactional
    public CreatorProblemDetailDto submitForValidation(Long problemId, User actor) {
        Problem problem = requireOwnerOrAdmin(problemId, actor);
        if (problem.getStatus() != ProblemStatus.DRAFT
                && problem.getStatus() != ProblemStatus.CHANGES_REQUESTED
                && problem.getStatus() != ProblemStatus.RETIRED) {
            throw ServiceException.badRequest(
                    "Only DRAFT, CHANGES_REQUESTED, or RETIRED problems can be submitted for validation"
            );
        }
        validateTestCasesBeforePublication(problem.getId());
        problem.setStatus(ProblemStatus.PENDING);
        problem.setSubmittedAt(LocalDateTime.now());
        Problem saved = problemRepository.save(problem);
        return CreatorProblemDetailDto.from(saved, problemRepository.hasSubmissions(saved.getId()));
    }

    @Transactional
    public List<ProblemSummaryDto> listAdminProblems(String statusStr) {
        ProblemStatus status = null;
        if (statusStr != null && !statusStr.isBlank() && !"ALL".equalsIgnoreCase(statusStr)) {
            try {
                status = ProblemStatus.valueOf(statusStr.trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw ServiceException.badRequest("Invalid problem status: " + statusStr);
            }
        }
        List<Problem> problems = problemRepository.findByStatus(status);
        Map<Long, ProblemSubmissionStats> stats = submissionStatsForPublished(problems);
        return problems.stream()
                .map(p -> summaryWithStats(p, stats))
                .toList();
    }

    @Transactional
    public CreatorProblemDetailDto publishProblem(Long problemId) {
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        if (problem.getStatus() != ProblemStatus.PENDING) {
            throw ServiceException.badRequest("Only PENDING problems can be published");
        }
        validateTestCasesBeforePublication(problem.getId());
        problem.setStatus(ProblemStatus.PUBLISHED);
        if (problem.getPublishedAt() == null) {
            problem.setPublishedAt(LocalDateTime.now());
        }
        problem.setReviewComment(null);
        problem.setReviewedAt(LocalDateTime.now());
        problem.setSubmittedAt(null);
        Problem saved = problemRepository.save(problem);
        return CreatorProblemDetailDto.from(saved, problemRepository.hasSubmissions(saved.getId()));
    }

    @Transactional
    public CreatorProblemDetailDto rejectProblem(Long problemId, String reason) {
        String normalizedReason = validateReviewReason(reason);
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        if (problem.getStatus() != ProblemStatus.PENDING) {
            throw ServiceException.badRequest("Only PENDING problems can be rejected");
        }
        problem.setStatus(ProblemStatus.CHANGES_REQUESTED);
        problem.setReviewComment(normalizedReason);
        problem.setReviewedAt(LocalDateTime.now());
        problem.setSubmittedAt(null);
        Problem saved = problemRepository.save(problem);
        return CreatorProblemDetailDto.from(saved, problemRepository.hasSubmissions(saved.getId()));
    }

    private String validateReviewReason(String reason) {
        if (reason == null || reason.isBlank()) {
            throw ServiceException.badRequest("A review reason is required");
        }
        if (reason.length() > 500) {
            throw ServiceException.badRequest("A review reason cannot exceed 500 characters");
        }
        return reason.strip();
    }

    private Map<Long, ProblemSubmissionStats> submissionStatsForPublished(List<Problem> problems) {
        List<Long> publishedIds = problems.stream()
                .filter(problem -> problem.getStatus() == ProblemStatus.PUBLISHED)
                .map(Problem::getId)
                .toList();
        return submissionRepository.findProblemSubmissionStats(publishedIds);
    }

    private ProblemSummaryDto summaryWithStats(
            Problem problem,
            Map<Long, ProblemSubmissionStats> stats
    ) {
        if (problem.getStatus() != ProblemStatus.PUBLISHED) {
            return ProblemSummaryDto.from(problem, false);
        }
        ProblemSubmissionStats problemStats = stats.get(problem.getId());
        long submissions = problemStats != null ? problemStats.submissionCount() : 0L;
        long accepted = problemStats != null ? problemStats.acceptedCount() : 0L;
        return ProblemSummaryDto.from(problem, false, submissions, accepted);
    }

    @Transactional
    public CreatorProblemDetailDto retireProblem(Long problemId) {
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        problem.setStatus(ProblemStatus.RETIRED);
        Problem saved = problemRepository.save(problem);
        return CreatorProblemDetailDto.from(saved, problemRepository.hasSubmissions(saved.getId()));
    }

    private void validateTestCasesBeforePublication(Long problemId) {
        // Section 9.1: a problem needs at least one visible and one hidden test before validation/publication
        List<TestCase> tests = testCaseRepository.findByProblemId(problemId);
        long visibleCount = tests.stream().filter(TestCase::isVisible).count();
        long hiddenCount = tests.size() - visibleCount;
        if (visibleCount < 1 || hiddenCount < 1) {
            throw ServiceException.badRequest(
                    "A problem requires at least 1 visible sample test and 1 hidden test (found "
                    + visibleCount + " visible, " + hiddenCount + " hidden)"
            );
        }
    }

    private Problem requireOwnerOrAdmin(Long problemId, User actor) {
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        boolean isAdmin = actor.getRole() == Role.ADMIN;
        boolean isOwner = problem.getAuthor() != null && problem.getAuthor().getId().equals(actor.getId());
        if (!isAdmin && !isOwner) {
            throw ServiceException.forbidden("You do not have permission to manage this problem");
        }
        return problem;
    }

    private Set<Tag> resolveTags(List<String> tagNames) {
        Set<Tag> tags = new LinkedHashSet<>();
        if (tagNames != null) {
            for (String raw : tagNames) {
                if (raw != null && !raw.isBlank()) {
                    String trimmed = raw.trim();
                    if (trimmed.length() > 40) {
                        trimmed = trimmed.substring(0, 40);
                    }
                    tags.add(tagRepository.findOrCreate(trimmed));
                }
            }
        }
        return tags;
    }

    private String generateUniqueSlug(String title, Long currentProblemId) {
        String normalized = Normalizer.normalize(title, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (normalized.isBlank()) {
            normalized = "problem";
        }
        if (normalized.length() > 140) {
            normalized = normalized.substring(0, 140);
        }

        String candidate = normalized;
        int suffix = 2;
        while (true) {
            var existing = problemRepository.findBySlug(candidate);
            if (existing.isEmpty() || existing.get().getId().equals(currentProblemId)) {
                return candidate;
            }
            candidate = normalized + "-" + suffix++;
        }
    }

    private static String normalizeStarterCode(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw;
    }
}
