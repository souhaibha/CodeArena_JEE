package com.codearena.service;

import com.codearena.dto.CodeExecutionRequest;
import com.codearena.dto.RunResultDto;
import com.codearena.dto.SubmissionCreateResponseDto;
import com.codearena.dto.SubmissionDetailDto;
import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.TestOutcome;
import com.codearena.model.Language;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.TestCase;
import com.codearena.model.TestResult;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TestCaseRepository;
import jakarta.transaction.Status;
import jakarta.transaction.Synchronization;
import jakarta.transaction.TransactionSynchronizationRegistry;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.lang.reflect.Field;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubmissionServiceTest {

    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private ClassProblemRepository classProblemRepository;
    @Mock
    private TestCaseRepository testCaseRepository;
    @Mock
    private SubmissionRepository submissionRepository;
    @Mock
    private SubmissionWorker submissionWorker;
    @Mock
    private TransactionSynchronizationRegistry txSyncRegistry;

    private SubmissionService service;

    private User student;
    private User otherStudent;
    private User teacher;
    private Problem publishedProblem;
    private Language javaLang;

    @BeforeEach
    void setUp() throws Exception {
        service = new SubmissionService();
        inject("problemRepository", problemRepository);
        inject("classProblemRepository", classProblemRepository);
        inject("testCaseRepository", testCaseRepository);
        inject("submissionRepository", submissionRepository);
        inject("submissionWorker", submissionWorker);
        inject("txSyncRegistry", txSyncRegistry);
        student = new User("student1", "s1@codearena.edu", "hash", Role.STUDENT);
        student.setId(10L);
        otherStudent = new User("student2", "s2@codearena.edu", "hash", Role.STUDENT);
        otherStudent.setId(11L);
        teacher = new User("teacher1", "t1@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(20L);

        publishedProblem = new Problem();
        publishedProblem.setId(1L);
        publishedProblem.setTitle("Two Sum");
        publishedProblem.setSlug("two-sum");
        publishedProblem.setStatus(ProblemStatus.PUBLISHED);
        publishedProblem.setTimeLimitMs(2000);
        publishedProblem.setMemoryLimitMb(256);
        publishedProblem.setAuthor(teacher);

        javaLang = new Language("java", "Java 21", "codearena-runner-java:local", "Main.java", "javac Main.java", "java Main", true);
        javaLang.setId(1L);
    }

    @Test
    void rejectsEmptyBlankAndOversizedSourceCode() {
        CodeExecutionRequest empty = request("java", "   ");
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.runVisibleSamples(1L, empty, student)).getStatus());

        CodeExecutionRequest tooBig = request("java", "a".repeat(65_537));
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.submit(1L, tooBig, student)).getStatus());
        verifyNoInteractions(problemRepository, submissionRepository, submissionWorker);
    }

    @Test
    void runVisibleSamplesExecutesOnlyVisibleTestsAndTruncatesLongCompileOutput() {
        TestCase sample = new TestCase(1, "3 5\n", "8", true);
        sample.setId(101L);

        when(problemRepository.findById(1L)).thenReturn(Optional.of(publishedProblem));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);
        when(submissionRepository.findLanguageByCode("java")).thenReturn(Optional.of(javaLang));
        when(testCaseRepository.findVisibleByProblemId(1L)).thenReturn(List.of(sample));

        String longCompileOutput = "E".repeat(4500);
        JudgeResult judgeResult = new JudgeResult(
                com.codearena.judge.Verdict.CE,
                0,
                1,
                0,
                longCompileOutput,
                List.of(new TestOutcome(101L, com.codearena.judge.Verdict.CE, 0, ""))
        );
        when(submissionWorker.executeBoundedSync(any(JudgeRequest.class))).thenReturn(judgeResult);

        RunResultDto result = service.runVisibleSamples(1L, request("java", "class Main {}"), student);

        assertEquals(Verdict.CE, result.verdict());
        assertEquals(4000, result.compileOutput().length());
        assertEquals(1, result.tests().size());
        assertTrue(result.tests().get(0).visible());
        verify(testCaseRepository).findVisibleByProblemId(1L);
        verify(testCaseRepository, never()).findByProblemId(any());
        verify(submissionRepository, never()).save(any());
    }

    @Test
    void runVisibleSamplesReturnsInternalErrorWithoutStackTraceWhenJudgeFails() {
        TestCase sample = new TestCase(1, "1 2\n", "3", true);
        sample.setId(101L);

        when(problemRepository.findById(1L)).thenReturn(Optional.of(publishedProblem));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);
        when(submissionRepository.findLanguageByCode("java")).thenReturn(Optional.of(javaLang));
        when(testCaseRepository.findVisibleByProblemId(1L)).thenReturn(List.of(sample));
        when(submissionWorker.executeBoundedSync(any(JudgeRequest.class)))
                .thenThrow(new IllegalStateException("Docker daemon unreachable"));

        RunResultDto result = service.runVisibleSamples(1L, request("java", "class Main {}"), student);

        assertEquals(Verdict.IE, result.verdict());
        assertEquals(0, result.passedCount());
        assertEquals(1, result.totalCount());
        assertEquals("Judge unavailable", result.compileOutput());
        assertTrue(result.tests().isEmpty());
    }

    @Test
    void runVisibleSamplesRejectsWhenNoVisibleSampleTestsExist() {
        when(problemRepository.findById(1L)).thenReturn(Optional.of(publishedProblem));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);
        when(submissionRepository.findLanguageByCode("java")).thenReturn(Optional.of(javaLang));
        when(testCaseRepository.findVisibleByProblemId(1L)).thenReturn(List.of());

        ServiceException ex = assertThrows(
                ServiceException.class,
                () -> service.runVisibleSamples(1L, request("java", "class Main {}"), student)
        );
        assertEquals(Response.Status.BAD_REQUEST, ex.getStatus());
    }

    @Test
    void submitRejectsUnsupportedOrDisabledLanguageAndMissingTestCases() {
        when(problemRepository.findById(1L)).thenReturn(Optional.of(publishedProblem));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);

        when(submissionRepository.findLanguageByCode("rust")).thenReturn(Optional.empty());
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.submit(1L, request("rust", "fn main(){}"), student)).getStatus());

        Language disabled = new Language("cpp", "C++", "img", "main.cpp", "g++", "./a.out", false);
        when(submissionRepository.findLanguageByCode("cpp")).thenReturn(Optional.of(disabled));
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.submit(1L, request("cpp", "int main(){}"), student)).getStatus());

        when(submissionRepository.findLanguageByCode("java")).thenReturn(Optional.of(javaLang));
        when(testCaseRepository.findByProblemId(1L)).thenReturn(List.of());
        assertEquals(Response.Status.BAD_REQUEST,
                assertThrows(ServiceException.class, () -> service.submit(1L, request("java", "class Main{}"), student)).getStatus());
    }

    @Test
    void submitPersistsPendingSubmissionAndEnqueuesWorkerOnlyAfterCommit() {
        TestCase t1 = new TestCase(1, "1", "1", true);
        TestCase t2 = new TestCase(2, "2", "2", false);

        when(problemRepository.findById(1L)).thenReturn(Optional.of(publishedProblem));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);
        when(submissionRepository.findLanguageByCode("java")).thenReturn(Optional.of(javaLang));
        when(testCaseRepository.findByProblemId(1L)).thenReturn(List.of(t1, t2));
        when(submissionRepository.save(any(Submission.class))).thenAnswer(inv -> {
            Submission s = inv.getArgument(0);
            s.setId(77L);
            return s;
        });

        SubmissionCreateResponseDto response = service.submit(1L, request("java", "class Main {}"), student);

        assertEquals(77L, response.id());
        assertEquals(SubmissionStatus.PENDING, response.status());
        verify(submissionWorker, never()).enqueue(any());

        ArgumentCaptor<Synchronization> syncCaptor = ArgumentCaptor.forClass(Synchronization.class);
        verify(txSyncRegistry).registerInterposedSynchronization(syncCaptor.capture());

        // On rollback, worker must NOT be triggered
        syncCaptor.getValue().afterCompletion(Status.STATUS_ROLLEDBACK);
        verify(submissionWorker, never()).enqueue(any());

        // On commit, worker MUST be triggered with the saved submission id
        syncCaptor.getValue().afterCompletion(Status.STATUS_COMMITTED);
        verify(submissionWorker).enqueue(77L);
    }

    @Test
    void getSubmissionAllowsOwnerWithVisibleProblemAndBlocksOtherStudentsAndNonStudents() {
        TestCase hidden = new TestCase(1, "SECRET_IN", "SECRET_OUT", false);
        hidden.setId(5L);

        Submission sub = new Submission();
        sub.setId(99L);
        sub.setUser(student);
        sub.setProblem(publishedProblem);
        sub.setLanguage(javaLang);
        sub.setSourceCode("class Main {}");
        sub.setStatus(SubmissionStatus.DONE);
        sub.setVerdict(Verdict.WA);
        sub.setTestResults(List.of(new TestResult(sub, hidden, Verdict.WA, 20, "WRONG_OUT")));

        when(submissionRepository.findByIdWithDetails(99L)).thenReturn(Optional.of(sub));
        when(classProblemRepository.isProblemVisibleToStudent(10L, 1L)).thenReturn(true);

        SubmissionDetailDto detail = service.getSubmission(99L, student);
        assertEquals(99L, detail.id());
        assertNull(detail.testResults().get(0).input(), "Hidden test input must stay masked");
        assertNull(detail.testResults().get(0).expectedOutput(), "Hidden expected output must stay masked");
        assertNull(detail.testResults().get(0).actualOutput(), "Hidden actual output must stay masked");

        assertEquals(Response.Status.NOT_FOUND,
                assertThrows(ServiceException.class, () -> service.getSubmission(99L, otherStudent)).getStatus());
        assertEquals(Response.Status.NOT_FOUND,
                assertThrows(ServiceException.class, () -> service.getSubmission(99L, teacher)).getStatus());
    }

    private void inject(String fieldName, Object value) throws Exception {
        Field field = SubmissionService.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(service, value);
    }

    private static CodeExecutionRequest request(String lang, String code) {
        CodeExecutionRequest req = new CodeExecutionRequest();
        req.setLanguageCode(lang);
        req.setSourceCode(code);
        return req;
    }
}
