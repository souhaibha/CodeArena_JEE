package com.codearena.repository;

import com.codearena.model.ClassMember;
import com.codearena.model.ClassMemberId;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ClassMemberRepositoryTest {

    @Test
    void saveUsesManagedReferencesForDetachedClassAndStudent() throws Exception {
        EntityManager em = mock(EntityManager.class);
        ClassMemberRepository repository = new ClassMemberRepository();
        Field emField = ClassMemberRepository.class.getDeclaredField("em");
        emField.setAccessible(true);
        emField.set(repository, em);

        SchoolClass detachedClass = new SchoolClass();
        detachedClass.setId(41L);
        User detachedStudent = new User("student", "student@example.test", "hash", Role.STUDENT);
        detachedStudent.setId(73L);
        ClassMember member = new ClassMember(detachedClass, detachedStudent);
        ClassMemberId id = new ClassMemberId(41L, 73L);
        SchoolClass managedClass = new SchoolClass();
        User managedStudent = new User("student", "student@example.test", "hash", Role.STUDENT);

        when(em.find(ClassMember.class, id)).thenReturn(null);
        when(em.getReference(SchoolClass.class, 41L)).thenReturn(managedClass);
        when(em.getReference(User.class, 73L)).thenReturn(managedStudent);

        ClassMember result = repository.save(member);

        assertSame(member, result);
        assertSame(managedClass, result.getSchoolClass());
        assertSame(managedStudent, result.getStudent());
        verify(em).persist(member);
    }
}
