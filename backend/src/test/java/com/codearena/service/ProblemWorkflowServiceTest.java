package com.codearena.service;

import com.codearena.dto.ProblemUpsertRequest;
import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TagRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProblemWorkflowServiceTest {

    @Test
    void rejectingRequiresANonBlankReasonOfAtMost500Characters() {
        ProblemRepository problems = mock(ProblemRepository.class);
        ProblemWorkflowService service = service(problems, mock(TestCaseRepository.class));

        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.rejectProblem(1L, "  ")).getStatus());
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.rejectProblem(1L, "x".repeat(501))).getStatus());
        verify(problems, never()).save(any());
    }

    @Test
    void rejectingRequiresPendingStateAndPersistsReason() {
        ProblemRepository problems = mock(ProblemRepository.class);
        Problem draft = problem(ProblemStatus.DRAFT, teacher(7L, "owner"));
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(draft));
        ProblemWorkflowService service = service(problems, mock(TestCaseRepository.class));

        ServiceException error = assertThrows(ServiceException.class, () -> service.rejectProblem(1L, "Please revise"));
        assertEquals(Response.Status.BAD_REQUEST, error.getStatus());
        assertEquals(ProblemStatus.DRAFT, draft.getStatus());

        Problem pending = problem(ProblemStatus.PENDING, teacher(7L, "owner"));
        pending.setId(2L);
        when(problems.findByIdWithDetails(2L)).thenReturn(Optional.of(pending));
        when(problems.save(pending)).thenReturn(pending);
        when(problems.hasSubmissions(2L)).thenReturn(false);

        service.rejectProblem(2L, "  Add an edge-case test.  ");

        assertEquals(ProblemStatus.CHANGES_REQUESTED, pending.getStatus());
        assertEquals("Add an edge-case test.", pending.getReviewComment());
        assertNotNull(pending.getReviewedAt());
    }

    @Test
    void authorCanEditAndResubmitChangesRequestedProblemWithoutLosingComment() {
        ProblemRepository problems = mock(ProblemRepository.class);
        TestCaseRepository testCases = mock(TestCaseRepository.class);
        User author = teacher(7L, "owner");
        Problem problem = problem(ProblemStatus.CHANGES_REQUESTED, author);
        problem.setReviewComment("Add a boundary test.");
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(problem));
        when(problems.save(problem)).thenReturn(problem);
        when(problems.hasSubmissions(1L)).thenReturn(false);

        ProblemWorkflowService service = service(problems, testCases);
        ProblemUpsertRequest update = new ProblemUpsertRequest();
        update.setTitle("Problem");
        update.setStatement("Updated problem statement.");
        update.setDifficulty(Difficulty.MEDIUM);
        update.setTimeLimitMs(3000);
        update.setMemoryLimitMb(128);

        service.updateProblem(1L, update, author);

        assertEquals("Updated problem statement.", problem.getStatement());
        assertEquals(3000, problem.getTimeLimitMs());
        assertEquals(128, problem.getMemoryLimitMb());
        assertEquals(ProblemStatus.CHANGES_REQUESTED, problem.getStatus());
        assertEquals("Add a boundary test.", problem.getReviewComment());

        when(testCases.findByProblemId(1L)).thenReturn(List.of(
                new TestCase(1, "1", "1", true),
                new TestCase(2, "2", "2", false)
        ));

        service.submitForValidation(1L, author);

        assertEquals(ProblemStatus.PENDING, problem.getStatus());
        assertEquals("Add a boundary test.", problem.getReviewComment());
        assertNotNull(problem.getSubmittedAt());
    }

    @Test
    void publishingRequiresPendingReview() {
        ProblemRepository problems = mock(ProblemRepository.class);
        Problem problem = problem(ProblemStatus.DRAFT, teacher(7L, "owner"));
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(problem));
        ProblemWorkflowService service = service(problems, mock(TestCaseRepository.class));

        for (ProblemStatus status : List.of(ProblemStatus.DRAFT, ProblemStatus.CHANGES_REQUESTED,
                ProblemStatus.PUBLISHED, ProblemStatus.RETIRED)) {
            problem.setStatus(status);
            assertEquals(Response.Status.BAD_REQUEST,
                    assertThrows(ServiceException.class, () -> service.publishProblem(1L)).getStatus());
            assertEquals(status, problem.getStatus());
        }
        verify(problems, never()).save(any());
    }

    @Test
    void publishClearsTheReviewComment() {
        ProblemRepository problems = mock(ProblemRepository.class);
        TestCaseRepository testCases = mock(TestCaseRepository.class);
        Problem problem = problem(ProblemStatus.PENDING, teacher(7L, "owner"));
        problem.setReviewComment("Add a boundary test.");
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(problem));
        when(problems.save(problem)).thenReturn(problem);
        when(problems.hasSubmissions(1L)).thenReturn(false);
        when(testCases.findByProblemId(1L)).thenReturn(List.of(
                new TestCase(1, "1", "1", true),
                new TestCase(2, "2", "2", false)
        ));

        service(problems, testCases).publishProblem(1L);

        assertNull(problem.getReviewComment());
        assertNotNull(problem.getReviewedAt());
        assertNull(problem.getSubmittedAt());
    }

    @Test
    void teacherCannotReadAnotherTeachersChangesRequestedProblem() {
        ProblemRepository problems = mock(ProblemRepository.class);
        Problem problem = problem(ProblemStatus.CHANGES_REQUESTED, teacher(7L, "owner"));
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(problem));

        ServiceException error = assertThrows(
                ServiceException.class,
                () -> service(problems, mock(TestCaseRepository.class))
                        .getCreatorProblem(1L, teacher(8L, "other"))
        );

        assertEquals(Response.Status.FORBIDDEN, error.getStatus());
    }

    private static ProblemWorkflowService service(
            ProblemRepository problems,
            TestCaseRepository testCases
    ) {
        return new ProblemWorkflowService(
                problems,
                mock(TagRepository.class),
                testCases,
                mock(SubmissionRepository.class)
        );
    }

    private static Problem problem(ProblemStatus status, User author) {
        Problem problem = new Problem();
        problem.setId(1L);
        problem.setTitle("Problem");
        problem.setSlug("problem");
        problem.setStatement("Original problem statement.");
        problem.setStatus(status);
        problem.setAuthor(author);
        return problem;
    }

    private static User teacher(Long id, String username) {
        User user = new User(username, username + "@codearena.edu", "hash", Role.TEACHER);
        user.setId(id);
        return user;
    }
}
