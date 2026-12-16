package com.codearena.repository;

import com.codearena.model.ClassProblem;
import com.codearena.model.ClassProblemId;
import com.codearena.model.Problem;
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

class ClassProblemRepositoryTest {
    @Test
    void saveUsesManagedReferencesAndReturnsExistingAssignmentIdempotently() throws Exception {
        EntityManager em = mock(EntityManager.class);
        ClassProblemRepository repository = new ClassProblemRepository();
        Field field = ClassProblemRepository.class.getDeclaredField("em");
        field.setAccessible(true);
        field.set(repository, em);
        SchoolClass detachedClass = new SchoolClass(); detachedClass.setId(2L);
        Problem detachedProblem = new Problem(); detachedProblem.setId(3L);
        User detachedTeacher = new User("teacher", "teacher@example.test", "hash", Role.TEACHER);
        detachedTeacher.setId(4L);
        ClassProblem assignment = new ClassProblem(detachedClass, detachedProblem, detachedTeacher);
        ClassProblemId id = new ClassProblemId(2L, 3L);
        SchoolClass managedClass = new SchoolClass();
        Problem managedProblem = new Problem();
        User managedTeacher = new User("teacher", "teacher@example.test", "hash", Role.TEACHER);
        when(em.find(ClassProblem.class, id)).thenReturn(null);
        when(em.getReference(SchoolClass.class, 2L)).thenReturn(managedClass);
        when(em.getReference(Problem.class, 3L)).thenReturn(managedProblem);
        when(em.getReference(User.class, 4L)).thenReturn(managedTeacher);

        assertSame(assignment, repository.save(assignment));
        assertSame(managedClass, assignment.getSchoolClass());
        assertSame(managedProblem, assignment.getProblem());
        assertSame(managedTeacher, assignment.getAssignedBy());
        verify(em).persist(assignment);

        ClassProblem existing = new ClassProblem();
        when(em.find(ClassProblem.class, id)).thenReturn(existing);
        assertSame(existing, repository.save(assignment));
    }
}
