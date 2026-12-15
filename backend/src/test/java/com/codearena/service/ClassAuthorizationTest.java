package com.codearena.service;

import com.codearena.model.ClassMember;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassRepository;
import com.codearena.repository.SubjectRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.UserProblemProgressRepository;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ClassAuthorizationTest {
    private final ClassRepository classes = mock(ClassRepository.class);
    private final ClassMemberRepository members = mock(ClassMemberRepository.class);
    private final ClassService service = new ClassService(classes, members, mock(SubjectRepository.class),
            mock(SubmissionRepository.class), mock(UserProblemProgressRepository.class), new JoinCodeGenerator());

    @Test
    void teacherCannotReadAnotherTeachersClass() {
        SchoolClass schoolClass = schoolClass(22L, teacher(2L));
        when(classes.findByIdWithDetails(22L)).thenReturn(Optional.of(schoolClass));
        ServiceException ex = assertThrows(ServiceException.class, () -> service.requireClassAccess(teacher(1L), 22L));
        assertEquals(403, ex.getStatus().getStatusCode());
    }

    @Test
    void teacherCannotReadAnotherTeachersMembers() {
        SchoolClass schoolClass = schoolClass(22L, teacher(2L));
        when(classes.findByIdWithDetails(22L)).thenReturn(Optional.of(schoolClass));
        ServiceException ex = assertThrows(ServiceException.class, () -> service.listMembers(teacher(1L), 22L));
        assertEquals(403, ex.getStatus().getStatusCode());
        verifyNoInteractions(members);
    }

    @Test
    void studentOutsideClassIsForbiddenAndMemberCanRead() {
        SchoolClass schoolClass = schoolClass(22L, teacher(2L));
        when(classes.findByIdWithDetails(22L)).thenReturn(Optional.of(schoolClass));
        when(members.existsByClassIdAndStudentId(22L, 7L)).thenReturn(false, true);
        ServiceException ex = assertThrows(ServiceException.class, () -> service.requireClassAccess(student(7L), 22L));
        assertEquals(403, ex.getStatus().getStatusCode());
        assertSame(schoolClass, service.requireClassAccess(student(7L), 22L));
    }

    private static SchoolClass schoolClass(long id, User owner) {
        SchoolClass result = new SchoolClass();
        result.setId(id);
        result.setTeacher(owner);
        return result;
    }

    private static User teacher(long id) {
        User result = new User("teacher" + id, "t" + id + "@example.test", "hash", Role.TEACHER);
        result.setId(id);
        return result;
    }

    private static User student(long id) {
        User result = new User("student" + id, "s" + id + "@example.test", "hash", Role.STUDENT);
        result.setId(id);
        return result;
    }
}
