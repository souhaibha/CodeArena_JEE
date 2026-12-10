package com.codearena.service;

import com.codearena.dto.TestCaseDto;
import com.codearena.dto.TestCaseUpsertRequest;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;

@ApplicationScoped
public class TestCaseService {

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private TestCaseRepository testCaseRepository;

    @Transactional
    public TestCaseDto addTestCase(Long problemId, TestCaseUpsertRequest req, User actor) {
        Problem problem = requireEditableProblem(problemId, actor);

        int position = (req.getPosition() != null && req.getPosition() > 0)
                ? req.getPosition()
                : testCaseRepository.nextPosition(problemId);

        TestCase tc = new TestCase();
        tc.setProblem(problem);
        tc.setPosition(position);
        tc.setInput(req.getInput());
        tc.setExpectedOutput(req.getExpectedOutput());
        tc.setVisible(req.isVisible());
        tc.setCategory(req.isVisible() ? "SAMPLE" : "HIDDEN");

        if (problem.getStatus() == ProblemStatus.PUBLISHED && actor.getRole() != Role.ADMIN) {
            problem.setStatus(ProblemStatus.PENDING);
            problemRepository.save(problem);
        }

        TestCase saved = testCaseRepository.save(tc);
        return TestCaseDto.from(saved);
    }

    @Transactional
    public TestCaseDto updateTestCase(Long problemId, Long testCaseId, TestCaseUpsertRequest req, User actor) {
        Problem problem = requireEditableProblem(problemId, actor);
        TestCase tc = testCaseRepository.findById(testCaseId)
                .orElseThrow(() -> ServiceException.notFound("Test case not found: " + testCaseId));

        if (!tc.getProblem().getId().equals(problem.getId())) {
            throw ServiceException.badRequest("Test case does not belong to problem " + problemId);
        }

        tc.setInput(req.getInput());
        tc.setExpectedOutput(req.getExpectedOutput());
        tc.setVisible(req.isVisible());
        tc.setCategory(req.isVisible() ? "SAMPLE" : "HIDDEN");
        if (req.getPosition() != null && req.getPosition() > 0) {
            tc.setPosition(req.getPosition());
        }

        if (problem.getStatus() == ProblemStatus.PUBLISHED && actor.getRole() != Role.ADMIN) {
            problem.setStatus(ProblemStatus.PENDING);
            problemRepository.save(problem);
        }

        TestCase saved = testCaseRepository.save(tc);
        return TestCaseDto.from(saved);
    }

    @Transactional
    public void deleteTestCase(Long problemId, Long testCaseId, User actor) {
        Problem problem = requireEditableProblem(problemId, actor);
        TestCase tc = testCaseRepository.findById(testCaseId)
                .orElseThrow(() -> ServiceException.notFound("Test case not found: " + testCaseId));

        if (!tc.getProblem().getId().equals(problem.getId())) {
            throw ServiceException.badRequest("Test case does not belong to problem " + problemId);
        }

        testCaseRepository.delete(tc);

        // Re-index remaining positions cleanly (1..N) to preserve UNIQUE (problem_id, position)
        List<TestCase> remaining = testCaseRepository.findByProblemId(problemId);
        int pos = 1;
        for (TestCase item : remaining) {
            if (item.getPosition() != pos) {
                item.setPosition(pos);
                testCaseRepository.save(item);
            }
            pos++;
        }
    }

    private Problem requireEditableProblem(Long problemId, User actor) {
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + problemId));
        boolean isAdmin = actor.getRole() == Role.ADMIN;
        boolean isOwner = problem.getAuthor() != null && problem.getAuthor().getId().equals(actor.getId());
        if (!isAdmin && !isOwner) {
            throw ServiceException.forbidden("You can only edit test cases on your own problems");
        }
        return problem;
    }
}
