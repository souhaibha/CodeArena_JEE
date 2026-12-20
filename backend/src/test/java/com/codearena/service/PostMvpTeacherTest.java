package com.codearena.service;

import com.codearena.dto.ComputeOutputsRequest;
import com.codearena.dto.ComputeOutputsResponse;
import com.codearena.dto.CourseSourceDto;
import com.codearena.dto.ExtractSourceRequest;
import com.codearena.dto.ExtractedSourceDto;
import com.codearena.dto.GenerateProblemRequest;
import com.codearena.dto.GeneratedProblemDto;
import com.codearena.dto.ReviewSubmissionRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.JudgeService;
import com.codearena.judge.TestOutcome;
import com.codearena.judge.Verdict;
import com.codearena.model.Difficulty;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.PostMvpRepository;
import com.codearena.repository.ProblemRepository;
import jakarta.ws.rs.core.Response;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PostMvpTeacherTest {

    @Test
    void computeOutputsExtractsExactStdoutAndRejectsCompileOrRuntimeErrors() {
        JudgeService okJudge = req -> new JudgeResult(
                Verdict.WA,
                0,
                2,
                34,
                "",
                List.of(
                        new TestOutcome(1L, Verdict.WA, 18, "12\n"),
                        new TestOutcome(2L, Verdict.WA, 34, "42\n")
                )
        );
        ProblemGenerationService svc = new ProblemGenerationService(okJudge);
        ComputeOutputsResponse out = svc.computeOutputs(new ComputeOutputsRequest(
                "java",
                "public class Main { public static void main(String[] a) {} }",
                List.of("3 4", "6 7"),
                2000,
                256
        ));
        assertEquals(List.of("12", "42"), out.outputs());
        assertEquals(34, out.runtimeMs());

        // Compile error -> 400
        JudgeService ceJudge = req -> new JudgeResult(Verdict.CE, 0, 1, 0, "Main.java:1: error: ';'", List.of());
        ProblemGenerationService ceSvc = new ProblemGenerationService(ceJudge);
        ServiceException ceEx = assertThrows(ServiceException.class, () ->
                ceSvc.computeOutputs(new ComputeOutputsRequest("java", "bad code", List.of("1"), 2000, 256))
        );
        assertEquals(Response.Status.BAD_REQUEST, ceEx.getStatus());

        // Runtime error on test #2 -> 400
        JudgeService reJudge = req -> new JudgeResult(
                Verdict.RE,
                0,
                2,
                10,
                "",
                List.of(
                        new TestOutcome(1L, Verdict.WA, 5, "ok"),
                        new TestOutcome(2L, Verdict.RE, 10, "Exception")
                )
        );
        ProblemGenerationService reSvc = new ProblemGenerationService(reJudge);
        ServiceException reEx = assertThrows(ServiceException.class, () ->
                reSvc.computeOutputs(new ComputeOutputsRequest("java", "code", List.of("1", "2"), 2000, 256))
        );
        assertEquals(Response.Status.BAD_REQUEST, reEx.getStatus());
    }

    @Test
    void generateProblemAlwaysComputesExpectedOutputsViaJudge() {
        JudgeService mockJudge = req -> new JudgeResult(
                Verdict.WA,
                0,
                req.tests().size(),
                22,
                "",
                req.tests().stream()
                        .map(tc -> new TestOutcome(tc.id(), Verdict.WA, 15, "OUT-" + tc.position()))
                        .toList()
        );
        ProblemGenerationService svc = new ProblemGenerationService(mockJudge);
        GeneratedProblemDto generated = svc.generateProblem(
                new GenerateProblemRequest("Chapitre 3: Strings", Difficulty.EASY, "Count vowels", List.of(), null, null)
        );

        assertTrue(generated.verifiedByJudge());
        assertEquals(5, generated.testCases().size());
        assertEquals("OUT-1", generated.testCases().get(0).expectedOutput());
        assertEquals("OUT-5", generated.testCases().get(4).expectedOutput());
        assertFalse(generated.starterCode().isBlank());
        assertFalse(generated.referenceSolution().isBlank());
    }

    @Test
    void integrityFlagRulesNeverPenalizeFastSolvesOrPasteAlone() {
        // Below threshold, no paste -> CLEAN
        assertFalse(IntegrityService.shouldFlag(12_000, 0, 200, 60));

        // Large paste alone (student pasted from own IDE) with 0 away time -> CLEAN
        assertFalse(IntegrityService.shouldFlag(0, 500, 10, 60));

        // Fast solve (0 away time, typed cleanly) -> CLEAN
        assertFalse(IntegrityService.shouldFlag(0, 0, 80, 60));

        // Cumulative away >= threshold -> FLAGGED
        assertTrue(IntegrityService.shouldFlag(60_000, 0, 200, 60));

        // Large paste ratio + significant time away (>= 15s) -> FLAGGED
        assertTrue(IntegrityService.shouldFlag(20_000, 250, 30, 60));
    }

    @Test
    void teacherReviewEnforcesOwnershipAndAppliesClearOrInvalidate() {
        PostMvpRepository repo = mock(PostMvpRepository.class);
        IntegrityService service = new IntegrityService(repo, mock(ProblemRepository.class), mock(ClassProblemRepository.class));

        User ownerTeacher = new User();
        ownerTeacher.setId(5L);
        ownerTeacher.setRole(Role.TEACHER);

        User otherTeacher = new User();
        otherTeacher.setId(99L);
        otherTeacher.setRole(Role.TEACHER);

        when(repo.findSubmissionOwnership(42L)).thenReturn(Optional.of(
                new PostMvpRepository.SubmissionOwnership(42L, 7L, 5L, 12L, "AC", "FLAGGED")
        ));

        // Another teacher cannot review someone else's problem -> 403
        ServiceException forbidden = assertThrows(ServiceException.class, () ->
                service.reviewSubmission(42L, new ReviewSubmissionRequest("INVALIDATE"), otherTeacher)
        );
        assertEquals(Response.Status.FORBIDDEN, forbidden.getStatus());

        // Owner teacher can invalidate -> updates review_status + progress
        service.reviewSubmission(42L, new ReviewSubmissionRequest("INVALIDATE"), ownerTeacher);
        verify(repo).applyReviewDecision(42L, 12L, 7L, "INVALIDATED");

        // Owner teacher can clear -> restores CLEARED
        service.reviewSubmission(42L, new ReviewSubmissionRequest("CLEAR"), ownerTeacher);
        verify(repo).applyReviewDecision(42L, 12L, 7L, "CLEARED");
    }

    @Test
    void extractCourseSourceParsesRealPdfAndMarkdownAndRejectsInvalidBinary() throws Exception {
        ProblemGenerationService svc = new ProblemGenerationService(req -> null);

        // Build a real in-memory 1-page PDF using PDFBox
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (PDDocument doc = new PDDocument()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 12);
                cs.newLineAtOffset(50, 700);
                cs.showText("Chapter 5: Breadth-First Search on Unweighted Graphs");
                cs.endText();
            }
            doc.save(baos);
        }

        String pdfB64 = Base64.getEncoder().encodeToString(baos.toByteArray());
        ExtractedSourceDto pdfSource = svc.extractCourseSource(
                new ExtractSourceRequest("chapter5_graphs.pdf", "application/pdf", pdfB64)
        );
        assertEquals("PDF", pdfSource.kind());
        assertEquals(1, pdfSource.pageCount());
        assertTrue(pdfSource.content().contains("Breadth-First Search"));

        // Markdown note extraction
        String mdB64 = Base64.getEncoder().encodeToString("# Arrays\nSliding window maximum sum.".getBytes(StandardCharsets.UTF_8));
        ExtractedSourceDto mdSource = svc.extractCourseSource(
                new ExtractSourceRequest("arrays_notes.md", "text/markdown", mdB64)
        );
        assertEquals("MD", mdSource.kind());
        assertTrue(mdSource.content().contains("Sliding window"));

        // Fake PDF without %PDF- header -> 400
        String badPdf = Base64.getEncoder().encodeToString("NOT_A_PDF".getBytes(StandardCharsets.UTF_8));
        ServiceException ex = assertThrows(ServiceException.class, () ->
                svc.extractCourseSource(new ExtractSourceRequest("fake.pdf", "application/pdf", badPdf))
        );
        assertEquals(Response.Status.BAD_REQUEST, ex.getStatus());
    }

    @Test
    void generateProblemSupportsSourceGroundedDraftWithoutManualChapter() {
        JudgeService mockJudge = req -> new JudgeResult(
                Verdict.WA,
                0,
                req.tests().size(),
                18,
                "",
                req.tests().stream()
                        .map(tc -> new TestOutcome(tc.id(), Verdict.WA, 10, "VERIFIED-" + tc.position()))
                        .toList()
        );
        ProblemGenerationService svc = new ProblemGenerationService(mockJudge);
        GeneratedProblemDto generated = svc.generateProblem(new GenerateProblemRequest(
                "",
                Difficulty.EASY,
                "focus on strings from lecture",
                List.of(new CourseSourceDto("Lecture_03_Strings.pdf", "Counting vowels and consonants in ASCII strings.", "PDF")),
                null,
                null
        ));

        assertTrue(generated.verifiedByJudge());
        assertTrue(generated.statement().contains("Lecture_03_Strings.pdf"));
        assertEquals("VERIFIED-1", generated.testCases().get(0).expectedOutput());
    }

    @Test
    void generateProblemSupportsIterativeRefinementAndRejection() {
        JudgeService mockJudge = req -> new JudgeResult(
                Verdict.WA,
                0,
                req.tests().size(),
                15,
                "",
                req.tests().stream()
                        .map(tc -> new TestOutcome(tc.id(), Verdict.WA, 10, "OK-" + tc.position()))
                        .toList()
        );
        ProblemGenerationService svc = new ProblemGenerationService(mockJudge);

        GeneratedProblemDto v1 = svc.generateProblem(new GenerateProblemRequest(
                "Chapitre 1 : Entrées-Sorties",
                Difficulty.EASY,
                "",
                List.of(),
                null,
                null
        ));
        assertTrue(v1.verifiedByJudge());

        // Teacher rejects v1 and asks for another exercise -> must not repeat v1 title
        GeneratedProblemDto v2 = svc.generateProblem(new GenerateProblemRequest(
                "Chapitre 1 : Entrées-Sorties",
                Difficulty.EASY,
                "",
                List.of(),
                "Non, pas ça — propose un autre exercice",
                v1.title()
        ));
        assertTrue(v2.verifiedByJudge());
        assertNotEquals(v1.title(), v2.title());

        // Teacher asks specifically for a BFS graph problem in French and harder
        GeneratedProblemDto v3 = svc.generateProblem(new GenerateProblemRequest(
                "Chapitre 5 : Graphes",
                Difficulty.EASY,
                "",
                List.of(),
                "Plus difficile, fais un exercice sur les graphes BFS en français",
                v1.title() + " | " + v2.title()
        ));
        assertTrue(v3.verifiedByJudge());
        assertEquals(Difficulty.MEDIUM, v3.difficulty());
        assertTrue(v3.title().contains("BFS"));
        assertTrue(v3.statement().contains("Format d'entrée"));
    }
}
