package com.codearena.service;

import com.codearena.dto.AttemptSignalDto;
import com.codearena.dto.AttemptSignalRequest;
import com.codearena.dto.FlaggedAttemptDto;
import com.codearena.dto.ReviewSubmissionRequest;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.PostMvpRepository;
import com.codearena.repository.ProblemRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Optional;

/**
 * Integrity signals & teacher review service (Section 10 of project design document).
 * Records transparent browser focus/paste signals, flags combinations, and leaves
 * final Clear/Invalidate judgment strictly to the teacher.
 */
@ApplicationScoped
public class IntegrityService {

    private static final int LARGE_PASTE_MIN_CHARS = 80;
    private static final int PASTE_AWAY_MIN_MS = 15_000;

    @Inject
    private PostMvpRepository postMvpRepository;

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private ClassProblemRepository classProblemRepository;

    public IntegrityService() {
    }

    public IntegrityService(
            PostMvpRepository postMvpRepository,
            ProblemRepository problemRepository,
            ClassProblemRepository classProblemRepository
    ) {
        this.postMvpRepository = postMvpRepository;
        this.problemRepository = problemRepository;
        this.classProblemRepository = classProblemRepository;
    }

    /**
     * Section 10.2 flagging rule:
     * - Cumulative time away >= problem threshold (default 60s) -> FLAG
     * - Large paste ratio (>= 80 pasted chars AND pasted > 2x typed) TOGETHER with >= 15s away -> FLAG
     * - Fast solves or large paste alone without time away are NEVER flagged automatically.
     */
    public static boolean shouldFlag(int awayMs, int pastedChars, int typedChars, int focusThresholdSeconds) {
        int thresholdMs = Math.max(10, focusThresholdSeconds) * 1000;
        if (awayMs >= thresholdMs) {
            return true;
        }
        return pastedChars >= LARGE_PASTE_MIN_CHARS
                && pastedChars > typedChars * 2
                && awayMs >= PASTE_AWAY_MIN_MS;
    }

    public static double computePasteRatio(int pastedChars, int typedChars) {
        int total = pastedChars + typedChars;
        if (total <= 0) {
            return 0.0;
        }
        return Math.round((pastedChars * 1000.0) / total) / 10.0;
    }

    public static String explainFlagReason(int awayMs, int pastedChars, int typedChars, int focusThresholdSeconds) {
        int thresholdMs = Math.max(10, focusThresholdSeconds) * 1000;
        boolean awayExceeded = awayMs >= thresholdMs;
        boolean pasteWithAway = pastedChars >= LARGE_PASTE_MIN_CHARS
                && pastedChars > typedChars * 2
                && awayMs >= PASTE_AWAY_MIN_MS;

        if (awayExceeded && pasteWithAway) {
            return "Cumulative time away exceeded threshold + high paste ratio";
        }
        if (awayExceeded) {
            return "Cumulative time away exceeded " + Math.max(10, focusThresholdSeconds) + "s threshold";
        }
        if (pasteWithAway) {
            return "Large paste ratio combined with tab absences";
        }
        if (pastedChars >= LARGE_PASTE_MIN_CHARS) {
            return "Large paste logged (informational only)";
        }
        if (awayMs > 0) {
            return "Brief tab absence logged (below threshold)";
        }
        return "No anomalies";
    }

    @Transactional
    public AttemptSignalDto recordSignal(Long problemId, AttemptSignalRequest req, User student) {
        if (student == null || student.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students can record attempt signals");
        }
        if (req == null) {
            throw ServiceException.badRequest("Signal payload is required");
        }
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        if (problem.getStatus() != ProblemStatus.PUBLISHED
                || !classProblemRepository.isProblemVisibleToStudent(student.getId(), problemId)) {
            throw ServiceException.notFound("Problem not found: " + problemId);
        }

        // Cap individual deltas to avoid malformed/overflow values
        int awayMs = Math.min(Math.max(0, req.awayMsDelta()), 3_600_000);
        int awayCount = Math.min(Math.max(0, req.awayCountDelta()), 50);
        int pasted = Math.min(Math.max(0, req.pastedCharsDelta()), 100_000);
        int typed = Math.min(Math.max(0, req.typedCharsDelta()), 100_000);
        boolean locked = req.locked() && problem.isStrictLockMode();

        return postMvpRepository.upsertSignal(
                student.getId(),
                problemId,
                awayMs,
                awayCount,
                pasted,
                typed,
                locked,
                problem.getFocusThresholdSeconds()
        );
    }

    @Transactional
    public AttemptSignalDto getMySignal(Long problemId, User student) {
        if (student == null || student.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students can access their attempt signals");
        }
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        return postMvpRepository.findSignal(student.getId(), problemId, problem.getFocusThresholdSeconds())
                .orElse(new AttemptSignalDto(student.getId(), problemId, 0, 0, 0, 0, false, false));
    }

    public String evaluateReviewStatusForSubmission(long studentId, Problem problem) {
        if (postMvpRepository == null || problem == null || problem.getId() == null) {
            return "CLEAN";
        }
        Optional<AttemptSignalDto> signal = postMvpRepository.findSignal(
                studentId,
                problem.getId(),
                problem.getFocusThresholdSeconds()
        );
        if (signal.isEmpty()) {
            return "CLEAN";
        }
        AttemptSignalDto s = signal.get();
        return shouldFlag(s.awayMs(), s.pastedChars(), s.typedChars(), problem.getFocusThresholdSeconds())
                ? "FLAGGED"
                : "CLEAN";
    }

    @Transactional
    public List<FlaggedAttemptDto> listFlagsForProblem(Long problemId, User actor) {
        Problem problem = requireOwnerOrAdmin(problemId, actor);
        return postMvpRepository.listFlagsForProblem(problem.getId(), problem.getFocusThresholdSeconds());
    }

    @Transactional
    public void reviewSubmission(Long submissionId, ReviewSubmissionRequest req, User actor) {
        if (actor == null || (actor.getRole() != Role.TEACHER && actor.getRole() != Role.ADMIN)) {
            throw ServiceException.forbidden("Only teachers or admins can review flagged attempts");
        }
        if (req == null || req.action() == null) {
            throw ServiceException.badRequest("Review action is required (CLEAR or INVALIDATE)");
        }
        String normalized = req.action().trim().toUpperCase();
        String nextStatus;
        if ("CLEAR".equals(normalized) || "CLEARED".equals(normalized)) {
            nextStatus = "CLEARED";
        } else if ("INVALIDATE".equals(normalized) || "INVALIDATED".equals(normalized)) {
            nextStatus = "INVALIDATED";
        } else {
            throw ServiceException.badRequest("Review action must be CLEAR or INVALIDATE");
        }

        PostMvpRepository.SubmissionOwnership ownership = postMvpRepository.findSubmissionOwnership(submissionId)
                .orElseThrow(() -> ServiceException.notFound("Submission not found: " + submissionId));

        if (actor.getRole() != Role.ADMIN && !actor.getId().equals(ownership.authorId())) {
            throw ServiceException.forbidden("You can only review submissions on your own problems");
        }

        postMvpRepository.applyReviewDecision(
                ownership.submissionId(),
                ownership.studentId(),
                ownership.problemId(),
                nextStatus
        );
    }

    private Problem requireOwnerOrAdmin(Long problemId, User actor) {
        if (actor == null || (actor.getRole() != Role.TEACHER && actor.getRole() != Role.ADMIN)) {
            throw ServiceException.forbidden("Teacher or admin role required");
        }
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        if (actor.getRole() != Role.ADMIN
                && (problem.getAuthor() == null || !problem.getAuthor().getId().equals(actor.getId()))) {
            throw ServiceException.forbidden("You can only view flagged attempts on your own problems");
        }
        return problem;
    }
}
