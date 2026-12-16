package com.codearena.service;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AdminStudentSearchServiceTest {
    @Test void returnsPaginatedStudentsWithTheirClasses() {
        SubmissionRepository users = mock(SubmissionRepository.class);
        ClassMemberRepository members = mock(ClassMemberRepository.class);
        User student = new User("learner", "learner@example.test", "hash", Role.STUDENT); student.setId(7L);
        when(users.searchStudents("learn", 5L, 0, 20)).thenReturn(List.of(student));
        when(users.countStudents("learn", 5L)).thenReturn(1L);
        when(members.findClassLabelsForStudents(List.of(7L))).thenReturn(List.<Object[]>of(new Object[]{7L, 5L, "Math"}));
        User admin = new User("admin", "admin@example.test", "hash", Role.ADMIN);

        var page = new AdminStudentSearchService(users, members).search(admin, "learn", 5L, 0);

        assertEquals(1, page.totalElements());
        assertEquals("learner", page.items().get(0).username());
        assertEquals("Math", page.items().get(0).classes().get(0).className());
    }

    @Test void nonAdminCannotSearchStudents() {
        var service = new AdminStudentSearchService(mock(SubmissionRepository.class), mock(ClassMemberRepository.class));
        var student = new User("student", "student@example.test", "hash", Role.STUDENT);
        assertEquals(403, assertThrows(ServiceException.class, () -> service.search(student, null, null, 0))
                .getStatus().getStatusCode());
    }
}
