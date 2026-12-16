package com.codearena.service;

import com.codearena.dto.CodeExecutionRequest;
import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TagRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ClassMemberRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProblemAvailabilityTest {

    @Test
    void changesRequestedProblemDoesNotAppearInCatalog() {
        ProblemRepository problems = mock(ProblemRepository.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        ClassProblemRepository classProblems = mock(ClassProblemRepository.class);
        ClassMemberRepository members = mock(ClassMemberRepository.class);
        Problem problem = problem(ProblemStatus.CHANGES_REQUESTED, 7L);
        when(problems.searchAssignedToStudent(8L, null, null, null, null, 0, 10)).thenReturn(List.of(problem));
        when(problems.countAssignedToStudent(8L, null, null, null, null)).thenReturn(1L);
        when(classProblems.findStudentClassLabels(8L, List.of(1L))).thenReturn(List.of());
        User student = new User("student", "student@codearena.edu", "hash", Role.STUDENT);
        student.setId(8L);

        PageResponseDto<ProblemSummaryDto> page = new ProblemService(
                problems,
                mock(TagRepository.class),
                submissions,
                classProblems,
                members
        ).listPublishedProblems(null, null, null, 0, 10, student);

        assertEquals(List.of(), page.items());
    }

    @Test
    void teacherCannotCreatePersistedSubmissions() {
        ProblemRepository problems = mock(ProblemRepository.class);
        Problem problem = problem(ProblemStatus.CHANGES_REQUESTED, 7L);

        CodeExecutionRequest request = new CodeExecutionRequest();
        request.setLanguageCode("java");
        request.setSourceCode("class Main {}");
        User author = new User("owner", "owner@codearena.edu", "hash", Role.TEACHER);
        author.setId(7L);

        ServiceException error = assertThrows(
                ServiceException.class,
                () -> new SubmissionService(problems).submit(1L, request, author)
        );

        assertEquals(Response.Status.FORBIDDEN, error.getStatus());
        verify(problems, org.mockito.Mockito.never()).findById(1L);
    }

    private static Problem problem(ProblemStatus status, Long authorId) {
        User author = new User("owner", "owner@codearena.edu", "hash", Role.TEACHER);
        author.setId(authorId);
        Problem problem = new Problem();
        problem.setId(1L);
        problem.setStatus(status);
        problem.setAuthor(author);
        return problem;
    }
}
