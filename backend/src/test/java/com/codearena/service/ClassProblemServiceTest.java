package com.codearena.service;

import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class ClassProblemServiceTest {
    private final ClassService classes = mock(ClassService.class);
    private final ClassProblemRepository assignments = mock(ClassProblemRepository.class);
    private final ProblemRepository problems = mock(ProblemRepository.class);
    private final SubmissionRepository submissions = mock(SubmissionRepository.class);
    private final ClassProblemService service = new ClassProblemService(classes, assignments, problems, submissions);
    private final User teacher = user(1L, Role.TEACHER);
    private final User otherTeacher = user(2L, Role.TEACHER);
    private final SchoolClass ownClass = schoolClass(10L, teacher);
    private final Problem problem = new Problem();

    @BeforeEach void setUp() {
        problem.setId(20L); problem.setStatus(ProblemStatus.PUBLISHED); problem.setAuthor(teacher);
        when(classes.requireClassAccess(teacher, 10L)).thenReturn(ownClass);
        when(problems.findByIdWithDetails(20L)).thenReturn(Optional.of(problem));
        when(assignments.existsByClassIdAndProblemId(10L, 20L)).thenReturn(true);
        when(assignments.findByClassId(10L)).thenReturn(List.of());
    }

    @Test void teacherCannotAssignAnotherAuthorsProblem() {
        problem.setAuthor(otherTeacher);
        assertEquals(403, assertThrows(ServiceException.class, () -> service.assign(teacher, 10L, 20L)).getStatus().getStatusCode());
        verify(assignments, never()).save(any());
    }

    @Test void nonPublishedProblemsCannotBeAssigned() {
        problem.setStatus(ProblemStatus.PENDING);
        assertEquals(400, assertThrows(ServiceException.class, () -> service.assign(teacher, 10L, 20L)).getStatus().getStatusCode());
    }

    @Test void archivedClassesAreReadOnly() {
        ownClass.setArchived(true);
        assertEquals(409, assertThrows(ServiceException.class, () -> service.assign(teacher, 10L, 20L)).getStatus().getStatusCode());
    }

    @Test void assigningExistingProblemIsIdempotent() {
        when(assignments.findByClassId(10L)).thenReturn(List.of(assignment()));
        when(submissions.findProblemSubmissionStats(List.of(20L))).thenReturn(Map.of());
        service.assign(teacher, 10L, 20L);
        verify(assignments, never()).save(any());
    }

    private com.codearena.model.ClassProblem assignment() {
        var row = new com.codearena.model.ClassProblem(ownClass, problem, teacher);
        row.setAssignedAt(java.time.LocalDateTime.now());
        return row;
    }
    private static User user(Long id, Role role) { var user = new User(); user.setId(id); user.setRole(role); return user; }
    private static SchoolClass schoolClass(Long id, User teacher) { var c = new SchoolClass(); c.setId(id); c.setTeacher(teacher); return c; }
}
