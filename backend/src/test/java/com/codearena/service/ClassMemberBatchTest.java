package com.codearena.service;

import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassRepository;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ClassMemberBatchTest {
    @Test void reportsAllFivePerUsernameOutcomes() {
        User teacher = user(1L, "teacher", Role.TEACHER, true);
        SchoolClass schoolClass = schoolClass(10L, teacher);
        ClassRepository classes = mock(ClassRepository.class);
        ClassMemberRepository members = mock(ClassMemberRepository.class);
        SubmissionRepository users = mock(SubmissionRepository.class);
        when(classes.findByIdWithDetails(10L)).thenReturn(Optional.of(schoolClass));
        when(members.existsByClassIdAndStudentId(10L, 4L)).thenReturn(true);
        when(users.findUserByUsername("teacher")).thenReturn(Optional.of(teacher));
        when(users.findUserByUsername("inactive")).thenReturn(Optional.of(user(3L, "inactive", Role.STUDENT, false)));
        when(users.findUserByUsername("existing")).thenReturn(Optional.of(user(4L, "existing", Role.STUDENT, true)));
        when(users.findUserByUsername("newbie")).thenReturn(Optional.of(user(5L, "newbie", Role.STUDENT, true)));
        when(users.findUserByUsername("missing")).thenReturn(Optional.empty());
        ClassService service = new ClassService(classes, members, null, users, null, null);

        var result = service.addMembers(teacher, 10L, List.of("missing", "teacher", "inactive", "existing", "newbie"));

        assertEquals(List.of("not_found", "not_a_student", "inactive", "already_member", "added"),
                result.stream().map(r -> r.status()).toList());
        verify(members).save(any());
    }

    @Test void teacherCannotAddStudentsToAnotherTeachersClass() {
        User teacherA = user(1L, "teacher-a", Role.TEACHER, true);
        SchoolClass classB = schoolClass(10L, user(2L, "teacher-b", Role.TEACHER, true));
        ClassRepository classes = mock(ClassRepository.class);
        when(classes.findByIdWithDetails(10L)).thenReturn(Optional.of(classB));
        ClassService service = new ClassService(classes, mock(ClassMemberRepository.class), null,
                mock(SubmissionRepository.class), null, null);
        assertEquals(403, assertThrows(ServiceException.class,
                () -> service.addMembers(teacherA, 10L, List.of("student"))).getStatus().getStatusCode());
    }

    @Test void batchIsLimitedToOneHundredUsernames() {
        User admin = user(1L, "admin", Role.ADMIN, true);
        ClassService service = new ClassService(mock(ClassRepository.class), mock(ClassMemberRepository.class), null,
                mock(SubmissionRepository.class), null, null);
        assertEquals(400, assertThrows(ServiceException.class,
                () -> service.addMembers(admin, 1L, java.util.Collections.nCopies(101, "student")))
                .getStatus().getStatusCode());
    }

    private static User user(Long id, String name, Role role, boolean active) {
        User user = new User(name, name + "@example.test", "hash", role); user.setId(id); user.setActive(active); return user;
    }
    private static SchoolClass schoolClass(Long id, User teacher) {
        var subject = new Subject("Math"); subject.setId(3L);
        var c = new SchoolClass("Class", subject, teacher, "CODE1234"); c.setId(id); return c;
    }
}
