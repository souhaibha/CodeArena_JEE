package com.codearena.service;

import com.codearena.dto.PageResponseDto;
import com.codearena.dto.SubmissionHistoryItemDto;
import com.codearena.model.Difficulty;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.SubmissionRepository;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HistoryServiceTest {

    @Mock
    private SubmissionRepository submissionRepository;

    @InjectMocks
    private HistoryService service;

    private User student;
    private User teacher;
    private User admin;

    @BeforeEach
    void setUp() {
        student = new User("ali", "ali@codearena.edu", "hash", Role.STUDENT);
        student.setId(10L);
        teacher = new User("prof", "prof@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(20L);
        admin = new User("admin", "admin@codearena.edu", "hash", Role.ADMIN);
        admin.setId(1L);
    }

    @Test
    void rejectsNullUserTeacherAndAdmin() {
        assertEquals(Response.Status.FORBIDDEN,
                assertThrows(ServiceException.class, () -> service.getUserHistory(null, null, 0, 15)).getStatus());
        assertEquals(Response.Status.FORBIDDEN,
                assertThrows(ServiceException.class, () -> service.getUserHistory(teacher, null, 0, 15)).getStatus());
        assertEquals(Response.Status.FORBIDDEN,
                assertThrows(ServiceException.class, () -> service.getUserHistory(admin, null, 0, 15)).getStatus());
        verifyNoInteractions(submissionRepository);
    }

    @Test
    void clampsPaginationDefaultsAndCapsMaxPageSizeAtFifty() {
        when(submissionRepository.findByUser(10L, null, 0, 15)).thenReturn(List.of());
        when(submissionRepository.countByUser(10L, null)).thenReturn(0L);

        PageResponseDto<SubmissionHistoryItemDto> defaultSized = service.getUserHistory(student, null, -2, 0);
        assertEquals(0, defaultSized.page());
        assertEquals(15, defaultSized.size());

        when(submissionRepository.findByUser(10L, 7L, 1, 50)).thenReturn(List.of());
        when(submissionRepository.countByUser(10L, 7L)).thenReturn(0L);

        PageResponseDto<SubmissionHistoryItemDto> capped = service.getUserHistory(student, 7L, 1, 999);
        assertEquals(1, capped.page());
        assertEquals(50, capped.size());
    }

    @Test
    void mapsStudentSubmissionsToHistoryDtosWithTotalPages() {
        Problem problem = new Problem();
        problem.setId(5L);
        problem.setTitle("Somme de deux entiers");
        problem.setDifficulty(Difficulty.EASY);

        Language java = new Language("java", "Java 21", "img", "Main.java", "javac Main.java", "java Main", true);
        java.setId(1L);

        Submission s = new Submission();
        s.setId(100L);
        s.setUser(student);
        s.setProblem(problem);
        s.setLanguage(java);
        s.setStatus(SubmissionStatus.DONE);
        s.setVerdict(Verdict.AC);
        s.setPassedCount(4);
        s.setTotalCount(4);
        s.setRuntimeMs(38);
        s.setCreatedAt(LocalDateTime.of(2026, 12, 10, 18, 0));

        when(submissionRepository.findByUser(10L, 5L, 0, 15)).thenReturn(List.of(s));
        when(submissionRepository.countByUser(10L, 5L)).thenReturn(16L);

        PageResponseDto<SubmissionHistoryItemDto> page = service.getUserHistory(student, 5L, 0, 15);

        assertEquals(2, page.totalPages());
        assertEquals(16L, page.totalElements());
        assertEquals(1, page.items().size());
        SubmissionHistoryItemDto item = page.items().get(0);
        assertEquals(100L, item.id());
        assertEquals(5L, item.problemId());
        assertEquals("Somme de deux entiers", item.problemTitle());
        assertEquals("java", item.languageCode());
        assertEquals(Verdict.AC, item.verdict());
        assertEquals(4, item.passedCount());
        assertEquals(38, item.runtimeMs());
    }
}
