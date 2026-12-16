package com.codearena.service;

import com.codearena.dto.CodeExecutionRequest;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TagRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProblemClassAccessTest {
    private final ProblemRepository problems = mock(ProblemRepository.class);
    private final ClassProblemRepository assignments = mock(ClassProblemRepository.class);
    private final ClassMemberRepository members = mock(ClassMemberRepository.class);
    private final SubmissionRepository submissions = mock(SubmissionRepository.class);
    private final User student = user(10L, Role.STUDENT);
    private final User author = user(20L, Role.TEACHER);
    private final Problem published = problem(1L, ProblemStatus.PUBLISHED, author);

    @Test void assignedStudentSeesCatalogItemWithTheirClassLabels() {
        ProblemRepository repo = problems;
        when(repo.searchAssignedToStudent(10L, null, null, null, null, 0, 10)).thenReturn(List.of(published));
        when(repo.countAssignedToStudent(10L, null, null, null, null)).thenReturn(1L);
        when(assignments.findStudentClassLabels(10L, List.of(1L))).thenReturn(List.<Object[]>of(new Object[]{1L, 4L, "Math"}));
        var page = new ProblemService(repo, mock(TagRepository.class), submissions, assignments, members)
                .listPublishedProblems(null, null, null, 0, 10, null, student);
        assertEquals(1, page.totalElements());
        assertEquals(4L, page.items().get(0).classes().get(0).classId());
        assertEquals("Math", page.items().get(0).classes().get(0).className());
    }

    @Test void requestedClassMustBelongToStudent() {
        when(members.existsByClassIdAndStudentId(4L, 10L)).thenReturn(false);
        var service = new ProblemService(problems, mock(TagRepository.class), submissions, assignments, members);
        assertEquals(Response.Status.NOT_FOUND, assertThrows(ServiceException.class,
                () -> service.listPublishedProblems(null, null, null, 0, 10, 4L, student)).getStatus());
        verify(problems, never()).searchAssignedToStudent(any(), any(), any(), any(), any(), anyInt(), anyInt());
    }

    @Test void unassignedStudentGetsSameNotFoundForProblemDetailAndSampleRun() {
        when(problems.findByIdWithDetails(1L)).thenReturn(Optional.of(published));
        when(problems.findById(1L)).thenReturn(Optional.of(published));
        when(assignments.isProblemVisibleToStudent(10L, 1L)).thenReturn(false);
        var details = new ProblemService(problems, mock(TagRepository.class), submissions, assignments, members);
        var execution = new SubmissionService(problems, assignments);
        assertEquals(Response.Status.NOT_FOUND, assertThrows(ServiceException.class,
                () -> details.getProblemDetail(1L, student)).getStatus());
        CodeExecutionRequest request = new CodeExecutionRequest(); request.setSourceCode("x");
        assertEquals(Response.Status.NOT_FOUND, assertThrows(ServiceException.class,
                () -> execution.runVisibleSamples(1L, request, student)).getStatus());
    }

    @Test void authorAndAdminCanPreviewWhileOtherTeacherCannotReadDetails() {
        Problem draft = problem(2L, ProblemStatus.DRAFT, author);
        when(problems.findByIdWithDetails(2L)).thenReturn(Optional.of(draft));
        when(submissions.findSolvedProblemIdsByUser(20L)).thenReturn(Set.of());
        var service = new ProblemService(problems, mock(TagRepository.class), submissions, assignments, members);
        assertEquals(2L, service.getProblemDetail(2L, author).id());
        assertEquals(Response.Status.NOT_FOUND, assertThrows(ServiceException.class,
                () -> service.getProblemDetail(2L, user(21L, Role.TEACHER))).getStatus());
        assertEquals(2L, service.getProblemDetail(2L, user(30L, Role.ADMIN)).id());
    }

    @Test void teacherSubmissionIsForbiddenAndUnassignedStudentSubmissionDetailIsNotFound() {
        CodeExecutionRequest request = new CodeExecutionRequest(); request.setSourceCode("x");
        SubmissionService service = new SubmissionService(problems, assignments, submissions);
        assertEquals(Response.Status.FORBIDDEN, assertThrows(ServiceException.class,
                () -> service.submit(1L, request, author)).getStatus());

        Submission row = new Submission(); row.setId(50L); row.setUser(student); row.setProblem(published);
        when(submissions.findByIdWithDetails(50L)).thenReturn(Optional.of(row));
        when(assignments.isProblemVisibleToStudent(10L, 1L)).thenReturn(false);
        assertEquals(Response.Status.NOT_FOUND, assertThrows(ServiceException.class,
                () -> service.getSubmission(50L, student)).getStatus());
    }

    private static User user(Long id, Role role) { var u = new User(); u.setId(id); u.setRole(role); return u; }
    private static Problem problem(Long id, ProblemStatus status, User author) {
        var p = new Problem(); p.setId(id); p.setStatus(status); p.setAuthor(author); return p;
    }
}
