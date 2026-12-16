package com.codearena.service;

import com.codearena.dto.ClassSubmissionActivityDto;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ClassActivityServiceTest {
    @Test void returnsFilteredPagedProjectionWithoutSourceCode() {
        ClassService classes = mock(ClassService.class);
        SubmissionRepository submissions = mock(SubmissionRepository.class);
        User teacher = new User("teacher", "teacher@example.test", "hash", Role.TEACHER);
        var row = new ClassSubmissionActivityDto("student", "Sum", "java", Verdict.AC, 3, 3,
                LocalDateTime.of(2026, 12, 16, 10, 0));
        when(submissions.findClassActivity(4L, 8L, 9L, Verdict.AC, 1, 20)).thenReturn(List.of(row));
        when(submissions.countClassActivity(4L, 8L, 9L, Verdict.AC)).thenReturn(21L);

        var page = new ClassActivityService(classes, submissions).list(teacher, 4L, 8L, 9L, "ac", 1);

        verify(classes).requireClassAccess(teacher, 4L);
        assertEquals(21, page.totalElements());
        assertEquals("student", page.items().get(0).studentUsername());
        assertFalse(java.util.Arrays.stream(row.getClass().getRecordComponents()).anyMatch(c -> c.getName().equalsIgnoreCase("sourceCode")));
    }

    @Test void studentsAndInvalidVerdictsAreRejected() {
        ClassService classes = mock(ClassService.class);
        var service = new ClassActivityService(classes, mock(SubmissionRepository.class));
        User student = new User("student", "student@example.test", "hash", Role.STUDENT);
        assertEquals(403, assertThrows(ServiceException.class,
                () -> service.list(student, 4L, null, null, null, 0)).getStatus().getStatusCode());
        User teacher = new User("teacher", "teacher@example.test", "hash", Role.TEACHER);
        assertEquals(400, assertThrows(ServiceException.class,
                () -> service.list(teacher, 4L, null, null, "NOT_A_VERDICT", 0)).getStatus().getStatusCode());
    }
}
