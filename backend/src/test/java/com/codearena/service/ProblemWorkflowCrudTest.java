package com.codearena.service;

import com.codearena.dto.CreatorProblemDetailDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.ProblemUpsertRequest;
import com.codearena.dto.TestCaseUpsertRequest;
import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TagRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProblemWorkflowCrudTest {

    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private TagRepository tagRepository;
    @Mock
    private TestCaseRepository testCaseRepository;
    @Mock
    private SubmissionRepository submissionRepository;

    private ProblemWorkflowService service;
    private User teacher;
    private User admin;

    @BeforeEach
    void setUp() {
        service = new ProblemWorkflowService(problemRepository, tagRepository, testCaseRepository, submissionRepository);
        teacher = new User("prof", "prof@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(7L);
        admin = new User("admin", "admin@codearena.edu", "hash", Role.ADMIN);
        admin.setId(1L);
    }

    @Test
    void createProblemNormalizesAccentedSlugAvoidsCollisionsAndAppliesDefaults() {
        Problem existingSlug = new Problem();
        existingSlug.setId(99L);
        when(problemRepository.findBySlug("parite-et-carre")).thenReturn(Optional.of(existingSlug));
        when(problemRepository.findBySlug("parite-et-carre-2")).thenReturn(Optional.empty());
        when(tagRepository.findOrCreate(anyString())).thenAnswer(inv -> new Tag(inv.getArgument(0)));
        when(problemRepository.save(any(Problem.class))).thenAnswer(inv -> {
            Problem p = inv.getArgument(0);
            p.setId(10L);
            return p;
        });

        ProblemUpsertRequest req = new ProblemUpsertRequest();
        req.setTitle("  Parité et Carré !  ");
        req.setStatement("  Calculer le carré d'un entier.  ");
        req.setDifficulty(Difficulty.HARD);
        req.setTimeLimitMs(null);
        req.setMemoryLimitMb(null);
        req.setTags(List.of("  Mathématiques  ", "A".repeat(60), "   "));
        req.setTestCases(List.of(
                tc("2\n", "4", true),
                tc("9\n", "81", false)
        ));

        CreatorProblemDetailDto created = service.createProblem(req, teacher);

        assertEquals("Parité et Carré !", created.title());
        assertEquals("parite-et-carre-2", created.slug());
        assertEquals((short) 3, created.points());
        assertEquals(ProblemStatus.DRAFT, created.status());
        assertEquals(2000, created.timeLimitMs());
        assertEquals(256, created.memoryLimitMb());
        assertEquals(2, created.tags().size());
        assertTrue(created.tags().stream().allMatch(t -> t.length() <= 40));
        assertEquals(2, created.testCases().size());
        assertEquals(1, created.testCases().get(0).position());
        assertEquals(2, created.testCases().get(1).position());
    }

    @Test
    void updateProblemPreservesExistingTestCaseIdsWhenSubmissionsExistAndDemotesPublishedForTeacher() {
        Problem problem = new Problem();
        problem.setId(15L);
        problem.setTitle("Existing");
        problem.setSlug("existing");
        problem.setStatement("Old statement");
        problem.setDifficulty(Difficulty.EASY);
        problem.setStatus(ProblemStatus.PUBLISHED);
        problem.setAuthor(teacher);

        TestCase existingTc = new TestCase(1, "1", "1", true);
        existingTc.setId(501L);
        problem.addTestCase(existingTc);

        when(problemRepository.findByIdWithDetails(15L)).thenReturn(Optional.of(problem));
        when(problemRepository.hasSubmissions(15L)).thenReturn(true);
        when(problemRepository.save(problem)).thenReturn(problem);

        ProblemUpsertRequest req = new ProblemUpsertRequest();
        req.setTitle("Existing");
        req.setStatement("Revised statement");
        req.setDifficulty(Difficulty.MEDIUM);
        req.setTestCases(List.of(
                tc("10", "20", true),
                tc("100", "200", false)
        ));

        CreatorProblemDetailDto updated = service.updateProblem(15L, req, teacher);

        assertEquals(ProblemStatus.PENDING, updated.status(), "Teacher edit on PUBLISHED problem must require re-validation");
        assertEquals((short) 2, updated.points());
        assertEquals(2, problem.getTestCases().size());
        assertEquals(501L, problem.getTestCases().get(0).getId(), "Existing test case ID must be preserved when submissions exist");
        assertEquals("10", problem.getTestCases().get(0).getInput());
        assertEquals("100", problem.getTestCases().get(1).getInput());
    }

    @Test
    void deleteDraftProblemReturnsConflictWhenProblemHasSubmissions() {
        Problem problem = new Problem();
        problem.setId(20L);
        problem.setAuthor(teacher);
        problem.setStatus(ProblemStatus.PUBLISHED);

        when(problemRepository.findByIdWithDetails(20L)).thenReturn(Optional.of(problem));
        when(problemRepository.hasSubmissions(20L)).thenReturn(true);

        ServiceException conflict = assertThrows(
                ServiceException.class,
                () -> service.deleteDraftProblem(20L, teacher)
        );
        assertEquals(Response.Status.CONFLICT, conflict.getStatus());
        verify(problemRepository, never()).delete(any());

        // Without submissions, deletion succeeds
        when(problemRepository.hasSubmissions(20L)).thenReturn(false);
        service.deleteDraftProblem(20L, teacher);
        verify(problemRepository).delete(problem);
    }

    @Test
    void submitForValidationAndPublishRequireAtLeastOneVisibleAndOneHiddenTest() {
        Problem draft = new Problem();
        draft.setId(30L);
        draft.setTitle("Draft");
        draft.setSlug("draft");
        draft.setStatus(ProblemStatus.DRAFT);
        draft.setAuthor(teacher);

        when(problemRepository.findByIdWithDetails(30L)).thenReturn(Optional.of(draft));

        // Only visible test -> rejected
        when(testCaseRepository.findByProblemId(30L)).thenReturn(List.of(new TestCase(1, "1", "1", true)));
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.submitForValidation(30L, teacher)).getStatus());

        // Only hidden test -> rejected on publish as well
        draft.setStatus(ProblemStatus.PENDING);
        when(testCaseRepository.findByProblemId(30L)).thenReturn(List.of(new TestCase(1, "1", "1", false)));
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.publishProblem(30L)).getStatus());
    }

    @Test
    void retireProblemAndListAdminProblemsValidateStatusFilter() {
        Problem p = new Problem();
        p.setId(40L);
        p.setTitle("Old Problem");
        p.setSlug("old-problem");
        p.setDifficulty(Difficulty.EASY);
        p.setStatus(ProblemStatus.PUBLISHED);
        p.setAuthor(teacher);

        when(problemRepository.findByIdWithDetails(40L)).thenReturn(Optional.of(p));
        when(problemRepository.save(p)).thenReturn(p);
        when(problemRepository.hasSubmissions(40L)).thenReturn(true);

        CreatorProblemDetailDto retired = service.retireProblem(40L);
        assertEquals(ProblemStatus.RETIRED, retired.status());

        when(problemRepository.findByStatus(null)).thenReturn(List.of(p));
        when(submissionRepository.findProblemSubmissionStats(List.of())).thenReturn(Map.of());
        List<ProblemSummaryDto> all = service.listAdminProblems("ALL");
        assertEquals(1, all.size());

        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.listAdminProblems("UNKNOWN_STATUS")).getStatus());
    }

    private static TestCaseUpsertRequest tc(String input, String output, boolean visible) {
        TestCaseUpsertRequest req = new TestCaseUpsertRequest();
        req.setInput(input);
        req.setExpectedOutput(output);
        req.setVisible(visible);
        return req;
    }
}
