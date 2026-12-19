package com.codearena.service;

import com.codearena.dto.LanguageDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ProblemDetailDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.TagDto;
import com.codearena.model.Difficulty;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.SubmissionRepository.ProblemSubmissionStats;
import com.codearena.repository.TagRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProblemServiceTest {

    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private TagRepository tagRepository;
    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private ClassProblemRepository classProblemRepository;
    @Mock
    private ClassMemberRepository classMemberRepository;

    private ProblemService service;
    private User student;
    private User teacher;

    @BeforeEach
    void setUp() {
        service = new ProblemService(
                problemRepository,
                tagRepository,
                submissionRepository,
                classProblemRepository,
                classMemberRepository
        );
        student = new User("ali", "ali@codearena.edu", "hash", Role.STUDENT);
        student.setId(10L);
        teacher = new User("prof", "prof@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(20L);
    }

    @Test
    void listPublishedProblemsRejectsNullUserAndNonStudents() {
        ServiceException unauth = assertThrows(
                ServiceException.class,
                () -> service.listPublishedProblems(null, null, null, 0, 10, null)
        );
        assertEquals(Response.Status.UNAUTHORIZED, unauth.getStatus());

        ServiceException forbidden = assertThrows(
                ServiceException.class,
                () -> service.listPublishedProblems(null, null, null, 0, 10, teacher)
        );
        assertEquals(Response.Status.FORBIDDEN, forbidden.getStatus());
    }

    @Test
    void listPublishedProblemsClampsPaginationAndParsesDifficultyCaseInsensitively() {
        when(problemRepository.searchAssignedToStudent(10L, null, Difficulty.HARD, "Graphes", "dijkstra", 0, 50))
                .thenReturn(List.of());
        when(problemRepository.countAssignedToStudent(10L, null, Difficulty.HARD, "Graphes", "dijkstra"))
                .thenReturn(0L);
        when(submissionRepository.findSolvedProblemIdsByUser(10L)).thenReturn(Set.of());
        when(submissionRepository.findProblemSubmissionStats(List.of())).thenReturn(Map.of());
        when(classProblemRepository.findStudentClassLabels(10L, List.of())).thenReturn(List.of());

        PageResponseDto<ProblemSummaryDto> page = service.listPublishedProblems(
                "  hard ", "Graphes", "dijkstra", -3, 200, student
        );

        assertEquals(0, page.page());
        assertEquals(50, page.size());
        assertEquals(0L, page.totalElements());
        verify(problemRepository).searchAssignedToStudent(10L, null, Difficulty.HARD, "Graphes", "dijkstra", 0, 50);
    }

    @Test
    void listPublishedProblemsDefaultsNonPositiveSizeToTen() {
        when(problemRepository.searchAssignedToStudent(10L, null, null, null, null, 0, 10))
                .thenReturn(List.of());
        when(problemRepository.countAssignedToStudent(10L, null, null, null, null)).thenReturn(0L);
        when(submissionRepository.findSolvedProblemIdsByUser(10L)).thenReturn(Set.of());
        when(submissionRepository.findProblemSubmissionStats(List.of())).thenReturn(Map.of());
        when(classProblemRepository.findStudentClassLabels(10L, List.of())).thenReturn(List.of());

        PageResponseDto<ProblemSummaryDto> page = service.listPublishedProblems("   ", null, null, 0, 0, student);

        assertEquals(10, page.size());
    }

    @Test
    void listPublishedProblemsRejectsInvalidDifficulty() {
        ServiceException ex = assertThrows(
                ServiceException.class,
                () -> service.listPublishedProblems("EXTREME", null, null, 0, 10, student)
        );
        assertEquals(Response.Status.BAD_REQUEST, ex.getStatus());
        verifyNoInteractions(problemRepository);
    }

    @Test
    void listPublishedProblemsComputesSolvedFlagAndAcceptanceRate() {
        Problem p1 = publishedProblem(1L, "Two Sum", Difficulty.EASY);
        Problem p2 = publishedProblem(2L, "Knapsack", Difficulty.HARD);

        when(problemRepository.searchAssignedToStudent(10L, null, null, null, null, 0, 10))
                .thenReturn(List.of(p1, p2));
        when(problemRepository.countAssignedToStudent(10L, null, null, null, null)).thenReturn(2L);
        when(submissionRepository.findSolvedProblemIdsByUser(10L)).thenReturn(Set.of(1L));
        when(submissionRepository.findProblemSubmissionStats(List.of(1L, 2L))).thenReturn(Map.of(
                1L, new ProblemSubmissionStats(4L, 3L)
        ));
        when(classProblemRepository.findStudentClassLabels(10L, List.of(1L, 2L))).thenReturn(List.of());

        PageResponseDto<ProblemSummaryDto> page = service.listPublishedProblems(null, null, null, 0, 10, student);

        assertEquals(2, page.items().size());
        ProblemSummaryDto first = page.items().get(0);
        assertTrue(first.solved());
        assertEquals(4L, first.submissionCount());
        assertEquals(75.0, first.acceptanceRate());

        ProblemSummaryDto second = page.items().get(1);
        assertFalse(second.solved());
        assertEquals(0L, second.submissionCount());
        assertNull(second.acceptanceRate());
    }

    @Test
    void getProblemDetailMarksSolvedForStudentAndExposesOnlyVisibleSamples() {
        Problem p = publishedProblem(5L, "Sum", Difficulty.EASY);
        TestCase sample = new TestCase(1, "2 3\n", "5", true);
        sample.setId(101L);
        TestCase hidden = new TestCase(2, "99 1\n", "100", false);
        hidden.setId(102L);
        p.addTestCase(sample);
        p.addTestCase(hidden);

        when(problemRepository.findByIdWithDetails(5L)).thenReturn(Optional.of(p));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 5L)).thenReturn(true);
        when(submissionRepository.findSolvedProblemIdsByUser(10L)).thenReturn(Set.of(5L));

        ProblemDetailDto dto = service.getProblemDetail(5L, student);

        assertTrue(dto.solved());
        assertEquals(2, dto.totalTestsCount());
        assertEquals(1, dto.sampleTests().size());
        assertEquals("2 3\n", dto.sampleTests().get(0).input());
    }

    @Test
    void getProblemDetailReturnsNotFoundWhenMissingOrUnauthorizedWhenNullUser() {
        assertEquals(Response.Status.UNAUTHORIZED,
                assertThrows(ServiceException.class, () -> service.getProblemDetail(99L, null)).getStatus());

        when(problemRepository.findByIdWithDetails(99L)).thenReturn(Optional.empty());
        assertEquals(Response.Status.NOT_FOUND,
                assertThrows(ServiceException.class, () -> service.getProblemDetail(99L, student)).getStatus());
    }

    @Test
    void listTagsAndEnabledLanguagesMapRepositoryResultsToDtos() {
        Tag t1 = new Tag("Bases");
        t1.setId(1L);
        Tag t2 = new Tag("Graphes");
        t2.setId(2L);
        when(tagRepository.findAll()).thenReturn(List.of(t1, t2));

        Language java = new Language("java", "Java 21", "img-java", "Main.java", "javac Main.java", "java Main", true);
        java.setId(1L);
        Language python = new Language("python", "Python 3", "img-py", "main.py", null, "python3 main.py", true);
        python.setId(2L);
        when(submissionRepository.findEnabledLanguages()).thenReturn(List.of(java, python));

        List<TagDto> tags = service.listTags();
        List<LanguageDto> languages = service.listEnabledLanguages();

        assertEquals(List.of("Bases", "Graphes"), tags.stream().map(TagDto::name).toList());
        assertEquals(List.of("java", "python"), languages.stream().map(LanguageDto::code).toList());
    }

    private Problem publishedProblem(Long id, String title, Difficulty difficulty) {
        Problem p = new Problem();
        p.setId(id);
        p.setTitle(title);
        p.setSlug(title.toLowerCase().replace(" ", "-"));
        p.setStatement("Statement for " + title);
        p.setDifficulty(difficulty);
        p.setPoints(difficulty.getDefaultPoints());
        p.setStatus(ProblemStatus.PUBLISHED);
        p.setAuthor(teacher);
        return p;
    }
}
