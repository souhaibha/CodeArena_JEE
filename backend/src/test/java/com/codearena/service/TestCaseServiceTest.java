package com.codearena.service;

import com.codearena.dto.TestCaseDto;
import com.codearena.dto.TestCaseUpsertRequest;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TestCaseServiceTest {

    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private TestCaseRepository testCaseRepository;

    @InjectMocks
    private TestCaseService service;

    private User owner;
    private User otherTeacher;
    private User admin;
    private Problem problem;

    @BeforeEach
    void setUp() {
        owner = new User("owner", "owner@codearena.edu", "hash", Role.TEACHER);
        owner.setId(7L);
        otherTeacher = new User("other", "other@codearena.edu", "hash", Role.TEACHER);
        otherTeacher.setId(8L);
        admin = new User("admin", "admin@codearena.edu", "hash", Role.ADMIN);
        admin.setId(1L);

        problem = new Problem();
        problem.setId(50L);
        problem.setAuthor(owner);
        problem.setStatus(ProblemStatus.DRAFT);
    }

    @Test
    void addTestCaseAutoAssignsNextPositionAndSetsCategory() {
        when(problemRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(problem));
        when(testCaseRepository.nextPosition(50L)).thenReturn(3);
        when(testCaseRepository.save(any(TestCase.class))).thenAnswer(inv -> {
            TestCase tc = inv.getArgument(0);
            tc.setId(300L);
            return tc;
        });

        TestCaseUpsertRequest req = upsert("10 20\n", "30", false, null);
        TestCaseDto dto = service.addTestCase(50L, req, owner);

        assertEquals(300L, dto.id());
        assertEquals(3, dto.position());
        assertFalse(dto.visible());

        ArgumentCaptor<TestCase> captor = ArgumentCaptor.forClass(TestCase.class);
        verify(testCaseRepository).save(captor.capture());
        assertEquals("HIDDEN", captor.getValue().getCategory());
        assertEquals(ProblemStatus.DRAFT, problem.getStatus());
    }

    @Test
    void editingTestCaseOnPublishedProblemDemotesToPendingForTeacherButNotAdmin() {
        problem.setStatus(ProblemStatus.PUBLISHED);
        when(problemRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(problem));
        when(testCaseRepository.nextPosition(50L)).thenReturn(4);
        when(testCaseRepository.save(any(TestCase.class))).thenAnswer(inv -> inv.getArgument(0));

        // Admin edit keeps PUBLISHED
        service.addTestCase(50L, upsert("1", "1", true, null), admin);
        assertEquals(ProblemStatus.PUBLISHED, problem.getStatus());
        verify(problemRepository, never()).save(problem);

        // Owner teacher edit demotes PUBLISHED -> PENDING for re-validation
        service.addTestCase(50L, upsert("2", "2", true, null), owner);
        assertEquals(ProblemStatus.PENDING, problem.getStatus());
        verify(problemRepository).save(problem);
    }

    @Test
    void updateTestCaseRejectsMismatchedProblemAndUpdatesFieldsCleanly() {
        Problem otherProblem = new Problem();
        otherProblem.setId(99L);

        TestCase foreignTc = new TestCase(1, "x", "y", true);
        foreignTc.setId(10L);
        foreignTc.setProblem(otherProblem);

        when(problemRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(problem));
        when(testCaseRepository.findById(10L)).thenReturn(Optional.of(foreignTc));

        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class,
                        () -> service.updateTestCase(50L, 10L, upsert("a", "b", true, 1), owner)).getStatus());

        TestCase ownTc = new TestCase(1, "old", "oldOut", false);
        ownTc.setId(11L);
        ownTc.setProblem(problem);
        when(testCaseRepository.findById(11L)).thenReturn(Optional.of(ownTc));
        when(testCaseRepository.save(ownTc)).thenReturn(ownTc);

        TestCaseDto updated = service.updateTestCase(50L, 11L, upsert("newIn", "newOut", true, 2), owner);
        assertEquals("newIn", updated.input());
        assertEquals("newOut", updated.expectedOutput());
        assertTrue(updated.visible());
        assertEquals(2, updated.position());
        assertEquals("SAMPLE", ownTc.getCategory());
    }

    @Test
    void deleteTestCaseReindexesRemainingPositionsSequentially() {
        TestCase deleted = new TestCase(1, "1", "1", true);
        deleted.setId(1L);
        deleted.setProblem(problem);

        TestCase second = new TestCase(2, "2", "2", false);
        second.setId(2L);
        second.setProblem(problem);

        TestCase third = new TestCase(4, "3", "3", false);
        third.setId(3L);
        third.setProblem(problem);

        when(problemRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(problem));
        when(testCaseRepository.findById(1L)).thenReturn(Optional.of(deleted));
        when(testCaseRepository.findByProblemId(50L)).thenReturn(List.of(second, third));

        service.deleteTestCase(50L, 1L, owner);

        verify(testCaseRepository).delete(deleted);
        assertEquals(1, second.getPosition());
        assertEquals(2, third.getPosition());
        verify(testCaseRepository).save(second);
        verify(testCaseRepository).save(third);
    }

    @Test
    void nonOwnerTeacherIsForbiddenFromModifyingTestCases() {
        when(problemRepository.findByIdWithDetails(50L)).thenReturn(Optional.of(problem));

        ServiceException ex = assertThrows(
                ServiceException.class,
                () -> service.addTestCase(50L, upsert("1", "1", true, 1), otherTeacher)
        );
        assertEquals(Response.Status.FORBIDDEN, ex.getStatus());
        verifyNoInteractions(testCaseRepository);
    }

    private static TestCaseUpsertRequest upsert(String input, String output, boolean visible, Integer position) {
        TestCaseUpsertRequest req = new TestCaseUpsertRequest();
        req.setInput(input);
        req.setExpectedOutput(output);
        req.setVisible(visible);
        req.setPosition(position);
        return req;
    }
}
