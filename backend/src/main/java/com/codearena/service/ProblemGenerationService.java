package com.codearena.service;

import com.codearena.dto.ComputeOutputsRequest;
import com.codearena.dto.ComputeOutputsResponse;
import com.codearena.dto.CourseSourceDto;
import com.codearena.dto.ExtractSourceRequest;
import com.codearena.dto.ExtractedSourceDto;
import com.codearena.dto.GenerateProblemRequest;
import com.codearena.dto.GeneratedProblemDto;
import com.codearena.dto.TestCaseDto;
import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.JudgeService;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.judge.Verdict;
import com.codearena.model.Difficulty;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonArray;
import jakarta.json.JsonObject;
import jakarta.json.JsonReader;
import jakarta.ws.rs.core.Response;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

import java.io.IOException;
import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Post-MVP Teacher Tooling (Section 9):
 * - Level 3 reliable test case generation: runs a teacher's reference solution
 *   through the Docker judge sandbox to produce exact expected outputs.
 * - AI-assisted problem drafting verified by execution: the AI NEVER writes expected
 *   outputs; the Docker judge always computes and verifies every expected output.
 */
@ApplicationScoped
public class ProblemGenerationService {

    private static final Logger LOG = Logger.getLogger(ProblemGenerationService.class.getName());
    private static final Set<String> SUPPORTED_LANGUAGES = Set.of("java", "python");
    private static final Set<String> TEXT_EXTENSIONS = Set.of(".txt", ".md", ".markdown", ".java", ".py", ".csv", ".json", ".sql", ".c", ".cpp", ".tex");
    private static final int MAX_INPUTS = 30;
    private static final int MAX_SOURCE_CHARS = 65_536;
    private static final int MAX_UPLOAD_SOURCE_BYTES = 5 * 1024 * 1024;
    private static final int MAX_EXTRACTED_SOURCE_CHARS = 20_000;
    private static final int MAX_COMBINED_PROMPT_SOURCE_CHARS = 12_000;
    private static final int MAX_COURSE_SOURCES = 8;

    @Inject
    private SubmissionWorker submissionWorker;

    // Optional direct JudgeService override for unit tests
    private final JudgeService directJudge;

    public ProblemGenerationService() {
        this.directJudge = null;
    }

    public ProblemGenerationService(JudgeService directJudge) {
        this.directJudge = directJudge;
    }

    /**
     * Runs the teacher's reference solution on each input inside the isolated Docker judge
     * and records exact stdout as expected_output (Section 9.1 Level 3).
     */
    public ComputeOutputsResponse computeOutputs(ComputeOutputsRequest req) {
        if (req == null) {
            throw ServiceException.badRequest("Request body is required");
        }
        String languageCode = (req.languageCode() == null || req.languageCode().isBlank())
                ? "java"
                : req.languageCode().trim().toLowerCase(Locale.ROOT);
        if (!SUPPORTED_LANGUAGES.contains(languageCode)) {
            throw ServiceException.badRequest("Unsupported language: " + languageCode + " (use java or python)");
        }
        String source = req.referenceSolution();
        if (source == null || source.isBlank()) {
            throw ServiceException.badRequest("Reference solution source code is required");
        }
        if (source.length() > MAX_SOURCE_CHARS) {
            throw ServiceException.badRequest("Reference solution exceeds 64 KB limit");
        }
        List<String> inputs = req.inputs();
        if (inputs == null || inputs.isEmpty()) {
            throw ServiceException.badRequest("At least one test input is required");
        }
        if (inputs.size() > MAX_INPUTS) {
            throw ServiceException.badRequest("Maximum " + MAX_INPUTS + " inputs per run");
        }

        int timeLimitMs = req.timeLimitMs() != null ? Math.min(Math.max(req.timeLimitMs(), 250), 10_000) : 2000;
        int memoryLimitMb = req.memoryLimitMb() != null ? Math.min(Math.max(req.memoryLimitMb(), 64), 256) : 256;

        List<TestCaseData> syntheticTests = new ArrayList<>(inputs.size());
        for (int i = 0; i < inputs.size(); i++) {
            String in = inputs.get(i) != null ? inputs.get(i) : "";
            syntheticTests.add(new TestCaseData((long) (i + 1), i + 1, in, ""));
        }

        JudgeRequest judgeRequest = new JudgeRequest(languageCode, source, syntheticTests, timeLimitMs, memoryLimitMb);
        JudgeResult result;
        try {
            result = executeJudge(judgeRequest);
        } catch (Exception e) {
            LOG.log(Level.WARNING, "Judge failed while computing reference outputs", e);
            throw new ServiceException(Response.Status.SERVICE_UNAVAILABLE, "Docker judge is currently unavailable");
        }

        if (result.verdict() == Verdict.CE) {
            String diag = result.compileOutput() != null ? result.compileOutput().trim() : "Compilation failed";
            if (diag.length() > 1500) {
                diag = diag.substring(0, 1500);
            }
            throw ServiceException.badRequest("Reference solution failed to compile:\n" + diag);
        }

        if (result.tests().size() != inputs.size()) {
            throw ServiceException.badRequest("Reference solution did not produce outputs for all inputs");
        }

        List<String> outputs = new ArrayList<>(inputs.size());
        for (int i = 0; i < result.tests().size(); i++) {
            TestOutcome outcome = result.tests().get(i);
            if (outcome.verdict() != Verdict.AC && outcome.verdict() != Verdict.WA) {
                throw ServiceException.badRequest(
                        "Reference solution failed on input #" + (i + 1) + " with verdict " + outcome.verdict()
                );
            }
            String out = outcome.outputExcerpt() != null ? outcome.outputExcerpt().stripTrailing() : "";
            outputs.add(out);
        }

        return new ComputeOutputsResponse(outputs, result.maxRuntimeMs());
    }

    /**
     * Extracts clean text from a teacher's uploaded course document (PDF, Markdown, TXT, Java/Python)
     * for NotebookLM-style source-grounded problem drafting.
     */
    public ExtractedSourceDto extractCourseSource(ExtractSourceRequest req) {
        if (req == null || req.fileName() == null || req.fileName().isBlank()) {
            throw ServiceException.badRequest("File name is required");
        }
        if (req.base64Content() == null || req.base64Content().isBlank()) {
            throw ServiceException.badRequest("File content is required");
        }

        String fileName = req.fileName().trim();
        String lowerName = fileName.toLowerCase(Locale.ROOT);
        String mime = req.mimeType() != null ? req.mimeType().trim().toLowerCase(Locale.ROOT) : "";

        String b64 = req.base64Content().trim();
        int commaIdx = b64.indexOf(',');
        if (b64.startsWith("data:") && commaIdx > 0) {
            b64 = b64.substring(commaIdx + 1);
        }

        byte[] rawBytes;
        try {
            rawBytes = Base64.getDecoder().decode(b64);
        } catch (IllegalArgumentException e) {
            throw ServiceException.badRequest("Invalid base64 file payload");
        }

        if (rawBytes.length == 0) {
            throw ServiceException.badRequest("Uploaded file is empty");
        }
        if (rawBytes.length > MAX_UPLOAD_SOURCE_BYTES) {
            throw ServiceException.badRequest("Source file exceeds 5 MB limit");
        }

        boolean isPdf = lowerName.endsWith(".pdf") || "application/pdf".equals(mime);
        String kind;
        String extractedText;
        int pageCount = 1;

        if (isPdf) {
            if (rawBytes.length < 5
                    || rawBytes[0] != '%' || rawBytes[1] != 'P'
                    || rawBytes[2] != 'D' || rawBytes[3] != 'F' || rawBytes[4] != '-') {
                throw ServiceException.badRequest("File does not appear to be a valid PDF document");
            }
            kind = "PDF";
            try (PDDocument doc = Loader.loadPDF(rawBytes)) {
                pageCount = Math.max(1, doc.getNumberOfPages());
                PDFTextStripper stripper = new PDFTextStripper();
                stripper.setSortByPosition(true);
                stripper.setEndPage(Math.min(pageCount, 30));
                extractedText = stripper.getText(doc);
            } catch (IOException e) {
                LOG.log(Level.WARNING, "Failed to parse uploaded PDF source: " + fileName, e);
                throw ServiceException.badRequest("Could not read text from PDF file (ensure it is not encrypted or scanned-only)");
            }
        } else {
            boolean allowedExt = TEXT_EXTENSIONS.stream().anyMatch(lowerName::endsWith)
                    || mime.startsWith("text/");
            if (!allowedExt) {
                throw ServiceException.badRequest("Unsupported file type. Upload PDF, Markdown (.md), TXT, or code files.");
            }
            kind = lowerName.endsWith(".md") || lowerName.endsWith(".markdown") ? "MD" : "TXT";
            extractedText = new String(rawBytes, StandardCharsets.UTF_8);
        }

        String normalized = normalizeSourceText(extractedText);
        if (normalized.isEmpty()) {
            throw ServiceException.badRequest("No readable text could be extracted from " + fileName);
        }
        if (normalized.length() > MAX_EXTRACTED_SOURCE_CHARS) {
            normalized = normalized.substring(0, MAX_EXTRACTED_SOURCE_CHARS);
        }

        String excerpt = normalized.length() > 220
                ? normalized.substring(0, 220).trim() + "…"
                : normalized;

        return new ExtractedSourceDto(
                fileName,
                kind,
                excerpt,
                normalized,
                normalized.length(),
                pageCount
        );
    }

    private static String normalizeSourceText(String raw) {
        if (raw == null) return "";
        String cleaned = raw.replace("\r\n", "\n").replace('\r', '\n');
        // Strip non-printable control chars except newline and tab
        StringBuilder sb = new StringBuilder(cleaned.length());
        for (int i = 0; i < cleaned.length(); i++) {
            char c = cleaned.charAt(i);
            if (c == '\n' || c == '\t' || c >= 32) {
                sb.append(c);
            }
        }
        return sb.toString().replaceAll("\\n{3,}", "\n\n").trim();
    }

    /**
     * AI-assisted problem generation verified by Docker execution (Section 9.2).
     * Supports NotebookLM-style attached course sources (PDF, Markdown, notes).
     * Calls Gemini/Groq/Anthropic API when configured via environment variable, or falls back
     * to a course-aligned built-in synthesizer for offline classroom demos.
     * In ALL cases, expected outputs are exclusively computed by the Docker judge.
     */
    public GeneratedProblemDto generateProblem(GenerateProblemRequest req) {
        if ("false".equalsIgnoreCase(System.getenv("CODEARENA_AI_ENABLED"))) {
            throw new ServiceException(Response.Status.SERVICE_UNAVAILABLE, "AI problem generation is disabled by server configuration");
        }
        if (req == null) {
            throw ServiceException.badRequest("Request body is required");
        }
        List<CourseSourceDto> sanitizedSources = sanitizeSources(req.sources());
        String chapter = req.chapter() != null ? req.chapter().trim() : "";
        if (chapter.isEmpty()) {
            if (!sanitizedSources.isEmpty()) {
                chapter = stripExtension(sanitizedSources.get(0).title());
            } else {
                throw ServiceException.badRequest("Provide a chapter/topic or attach at least one course source");
            }
        }
        Difficulty baseDifficulty = req.difficulty() != null ? req.difficulty() : Difficulty.EASY;
        String idea = req.idea() != null ? req.idea().trim() : "";
        String feedback = capText(req.feedback(), 2000);
        String previousDraftSummary = capText(req.previousDraftSummary(), 2500);
        Difficulty difficulty = resolveDifficultyAdjustment(baseDifficulty, feedback);

        ProblemDraft draft = null;
        String source = "built-in-verified";

        String geminiKey = System.getenv("GEMINI_API_KEY");
        String groqKey = System.getenv("GROQ_API_KEY");
        String anthropicKey = System.getenv("ANTHROPIC_API_KEY");

        if (geminiKey != null && !geminiKey.isBlank()) {
            draft = tryDraftWithGemini(geminiKey.trim(), chapter, difficulty, idea, sanitizedSources, feedback, previousDraftSummary);
            if (draft != null) {
                source = "gemini-api";
            }
        }
        if (draft == null && groqKey != null && !groqKey.isBlank()) {
            draft = tryDraftWithGroq(groqKey.trim(), chapter, difficulty, idea, sanitizedSources, feedback, previousDraftSummary);
            if (draft != null) {
                source = "groq-api";
            }
        }
        if (draft == null && anthropicKey != null && !anthropicKey.isBlank()) {
            draft = tryDraftWithAnthropic(anthropicKey.trim(), chapter, difficulty, idea, sanitizedSources, feedback, previousDraftSummary);
            if (draft != null) {
                source = "anthropic-api";
            }
        }

        if (draft == null) {
            draft = synthesizeCourseAlignedDraft(chapter, difficulty, idea, sanitizedSources, feedback, previousDraftSummary);
            source = sanitizedSources.isEmpty() ? "built-in-verified" : "built-in-sources-verified";
        }

        // Golden rule (Section 9.2): NEVER trust AI-written outputs — always execute referenceSolution in Docker!
        ComputeOutputsResponse computed;
        try {
            List<String> rawInputs = draft.inputs().stream().map(DraftInput::input).toList();
            computed = computeOutputs(new ComputeOutputsRequest(
                    "java",
                    draft.referenceSolution(),
                    rawInputs,
                    2000,
                    256
            ));
        } catch (ServiceException ex) {
            if (!source.startsWith("built-in")) {
                LOG.log(Level.WARNING, "External AI draft (" + source + ") failed Docker judge verification; falling back to built-in synthesizer", ex);
                draft = synthesizeCourseAlignedDraft(chapter, difficulty, idea, sanitizedSources, feedback, previousDraftSummary);
                source = sanitizedSources.isEmpty() ? "built-in-verified" : "built-in-sources-verified";
                List<String> fallbackInputs = draft.inputs().stream().map(DraftInput::input).toList();
                computed = computeOutputs(new ComputeOutputsRequest(
                        "java",
                        draft.referenceSolution(),
                        fallbackInputs,
                        2000,
                        256
                ));
            } else {
                throw ex;
            }
        }

        List<TestCaseDto> verifiedTests = new ArrayList<>(draft.inputs().size());
        for (int i = 0; i < draft.inputs().size(); i++) {
            verifiedTests.add(new TestCaseDto(
                    null,
                    i + 1,
                    draft.inputs().get(i).input(),
                    computed.outputs().get(i),
                    draft.inputs().get(i).visible()
            ));
        }

        return new GeneratedProblemDto(
                draft.title(),
                draft.statement(),
                difficulty,
                2000,
                256,
                draft.tags(),
                draft.starterCode(),
                draft.referenceSolution(),
                verifiedTests,
                source,
                true
        );
    }

    private JudgeResult executeJudge(JudgeRequest request) {
        if (directJudge != null) {
            return directJudge.judge(request);
        }
        return submissionWorker.executeBoundedSync(request);
    }

    private record DraftInput(String input, boolean visible) {
    }

    private record ProblemDraft(
            String title,
            String statement,
            List<String> tags,
            String starterCode,
            String referenceSolution,
            List<DraftInput> inputs
    ) {
    }

    private ProblemDraft tryDraftWithGemini(
            String apiKey,
            String chapter,
            Difficulty difficulty,
            String idea,
            List<CourseSourceDto> sources,
            String feedback,
            String previousDraftSummary
    ) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea, sources, feedback, previousDraftSummary);
            JsonObject payload = Json.createObjectBuilder()
                    .add("contents", Json.createArrayBuilder()
                            .add(Json.createObjectBuilder()
                                    .add("parts", Json.createArrayBuilder()
                                            .add(Json.createObjectBuilder().add("text", prompt)))))
                    .add("generationConfig", Json.createObjectBuilder()
                            .add("responseMimeType", "application/json"))
                    .build();

            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                LOG.warning("Gemini API returned status " + response.statusCode() + "; falling back to built-in synthesizer");
                return null;
            }
            try (JsonReader reader = Json.createReader(new StringReader(response.body()))) {
                JsonObject root = reader.readObject();
                String text = root.getJsonArray("candidates").getJsonObject(0)
                        .getJsonObject("content").getJsonArray("parts").getJsonObject(0)
                        .getString("text");
                return parseAiDraftJson(text, chapter);
            }
        } catch (Exception e) {
            LOG.log(Level.WARNING, "Gemini draft generation failed; using built-in synthesizer", e);
            return null;
        }
    }

    private ProblemDraft tryDraftWithGroq(
            String apiKey,
            String chapter,
            Difficulty difficulty,
            String idea,
            List<CourseSourceDto> sources,
            String feedback,
            String previousDraftSummary
    ) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea, sources, feedback, previousDraftSummary);
            JsonObject payload = Json.createObjectBuilder()
                    .add("model", "llama-3.3-70b-versatile")
                    .add("temperature", 0.4)
                    .add("response_format", Json.createObjectBuilder().add("type", "json_object"))
                    .add("messages", Json.createArrayBuilder()
                            .add(Json.createObjectBuilder()
                                    .add("role", "system")
                                    .add("content", "You are a university computer science professor who outputs strictly valid JSON."))
                            .add(Json.createObjectBuilder()
                                    .add("role", "user")
                                    .add("content", prompt)))
                    .build();

            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.groq.com/openai/v1/chat/completions"))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                LOG.warning("Groq API returned status " + response.statusCode() + "; falling back to built-in synthesizer");
                return null;
            }
            try (JsonReader reader = Json.createReader(new StringReader(response.body()))) {
                JsonObject root = reader.readObject();
                String text = root.getJsonArray("choices").getJsonObject(0)
                        .getJsonObject("message").getString("content");
                return parseAiDraftJson(text, chapter);
            }
        } catch (Exception e) {
            LOG.log(Level.WARNING, "Groq draft generation failed; using built-in synthesizer", e);
            return null;
        }
    }

    private ProblemDraft tryDraftWithAnthropic(
            String apiKey,
            String chapter,
            Difficulty difficulty,
            String idea,
            List<CourseSourceDto> sources,
            String feedback,
            String previousDraftSummary
    ) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea, sources, feedback, previousDraftSummary);
            JsonObject payload = Json.createObjectBuilder()
                    .add("model", "claude-3-5-haiku-latest")
                    .add("max_tokens", 2048)
                    .add("messages", Json.createArrayBuilder()
                            .add(Json.createObjectBuilder()
                                    .add("role", "user")
                                    .add("content", prompt)))
                    .build();

            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.anthropic.com/v1/messages"))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .header("x-api-key", apiKey)
                    .header("anthropic-version", "2023-06-01")
                    .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                LOG.warning("Anthropic API returned status " + response.statusCode() + "; falling back to built-in synthesizer");
                return null;
            }
            try (JsonReader reader = Json.createReader(new StringReader(response.body()))) {
                JsonObject root = reader.readObject();
                String text = root.getJsonArray("content").getJsonObject(0).getString("text");
                return parseAiDraftJson(text, chapter);
            }
        } catch (Exception e) {
            LOG.log(Level.WARNING, "Anthropic draft generation failed; using built-in synthesizer", e);
            return null;
        }
    }

    private static List<CourseSourceDto> sanitizeSources(List<CourseSourceDto> raw) {
        if (raw == null || raw.isEmpty()) return List.of();
        List<CourseSourceDto> clean = new ArrayList<>();
        int remainingBudget = MAX_COMBINED_PROMPT_SOURCE_CHARS;
        for (CourseSourceDto s : raw) {
            if (clean.size() >= MAX_COURSE_SOURCES || remainingBudget <= 0) break;
            if (s == null || s.content() == null || s.content().isBlank()) continue;
            String title = (s.title() == null || s.title().isBlank()) ? ("Source " + (clean.size() + 1)) : s.title().trim();
            if (title.length() > 100) title = title.substring(0, 100);
            String kind = (s.kind() == null || s.kind().isBlank()) ? "NOTE" : s.kind().trim().toUpperCase(Locale.ROOT);
            String content = normalizeSourceText(s.content());
            if (content.isEmpty()) continue;
            if (content.length() > remainingBudget) {
                content = content.substring(0, remainingBudget);
            }
            remainingBudget -= content.length();
            clean.add(new CourseSourceDto(title, content, kind));
        }
        return clean;
    }

    private static String stripExtension(String fileName) {
        if (fileName == null) return "Course Topic";
        int dot = fileName.lastIndexOf('.');
        String base = dot > 0 ? fileName.substring(0, dot) : fileName;
        return base.replace('_', ' ').replace('-', ' ').trim();
    }

    private static String capText(String raw, int maxLen) {
        if (raw == null) return "";
        String trimmed = raw.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }

    private static Difficulty resolveDifficultyAdjustment(Difficulty current, String feedback) {
        if (feedback == null || feedback.isBlank()) return current;
        String lower = feedback.toLowerCase(Locale.ROOT);
        if (lower.contains("plus simple") || lower.contains("simpler") || lower.contains("easier")
                || lower.contains("facile") || lower.contains("easy")) {
            return current == Difficulty.HARD ? Difficulty.MEDIUM : Difficulty.EASY;
        }
        if (lower.contains("plus difficile") || lower.contains("harder") || lower.contains("plus dur")
                || lower.contains("difficile") || lower.contains("hard") || lower.contains("avanc")) {
            return current == Difficulty.EASY ? Difficulty.MEDIUM : Difficulty.HARD;
        }
        if (lower.contains("moyen") || lower.contains("medium") || lower.contains("interm")) {
            return Difficulty.MEDIUM;
        }
        return current;
    }

    private static String buildAiPrompt(
            String chapter,
            Difficulty difficulty,
            String idea,
            List<CourseSourceDto> sources,
            String feedback,
            String previousDraftSummary
    ) {
        StringBuilder sourcesBlock = new StringBuilder();
        if (sources != null && !sources.isEmpty()) {
            sourcesBlock.append("\nAttached Course Sources (NotebookLM grounding — base the exercise directly on concepts, notation, and algorithms from these sources):\n");
            for (int i = 0; i < sources.size(); i++) {
                CourseSourceDto s = sources.get(i);
                sourcesBlock.append("--- SOURCE ").append(i + 1)
                        .append(" [").append(s.kind()).append("]: ").append(s.title()).append(" ---\n")
                        .append(s.content()).append("\n");
            }
        }
        StringBuilder refinementBlock = new StringBuilder();
        if ((previousDraftSummary != null && !previousDraftSummary.isEmpty())
                || (feedback != null && !feedback.isEmpty())) {
            refinementBlock.append("\nTEACHER REFINEMENT / CLARIFICATION REQUEST:\n");
            if (previousDraftSummary != null && !previousDraftSummary.isEmpty()) {
                refinementBlock.append("Previous draft(s) already shown to the teacher:\n")
                        .append(previousDraftSummary).append("\n");
            }
            if (feedback != null && !feedback.isEmpty()) {
                refinementBlock.append("Teacher feedback: ").append(feedback).append("\n");
            }
            refinementBlock.append("IMPORTANT: Carefully follow the teacher's feedback. If they rejected the previous draft or asked for a different problem, design a COMPLETELY DIFFERENT exercise (new title and algorithm, never repeat a previous draft). If they asked for clarifications, language change (e.g. French), constraints, or difficulty adjustments, apply them directly.\n");
        }
        return """
                You are designing a university programming exercise for CodeArena (Java 21, stdin/stdout).
                Chapter/Topic: %s
                Difficulty: %s
                Teacher instructions (optional): %s
                %s%s
                Return ONLY valid JSON with this exact schema (DO NOT include expected outputs — the judge computes them):
                {
                  "title": "Short clear title (3-80 chars)",
                  "statement": "Markdown problem statement with Input Format, Output Format, and Constraints",
                  "tags": ["%s", "TopicTag"],
                  "starterCode": "Java 21 Main class starter template with Scanner input reading",
                  "referenceSolution": "Complete compilable Java 21 public class Main solution",
                  "inputs": [
                    { "input": "sample 1 stdin", "visible": true },
                    { "input": "sample 2 stdin", "visible": true },
                    { "input": "edge case stdin", "visible": false },
                    { "input": "hidden test 1 stdin", "visible": false },
                    { "input": "hidden test 2 stdin", "visible": false }
                  ]
                }
                """.formatted(
                chapter,
                difficulty.name(),
                idea.isEmpty() ? "none" : idea,
                sourcesBlock.toString(),
                refinementBlock.toString(),
                chapter
        );
    }

    private static ProblemDraft parseAiDraftJson(String rawText, String fallbackChapter) {
        String cleaned = rawText.trim();
        int firstBrace = cleaned.indexOf('{');
        int lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace < 0 || lastBrace <= firstBrace) {
            return null;
        }
        cleaned = cleaned.substring(firstBrace, lastBrace + 1);
        try (JsonReader reader = Json.createReader(new StringReader(cleaned))) {
            JsonObject obj = reader.readObject();
            String title = obj.getString("title", "").trim();
            String statement = obj.getString("statement", "").trim();
            String starterCode = obj.getString("starterCode", "").trim();
            String refSolution = obj.getString("referenceSolution", "").trim();
            if (title.length() < 3 || statement.length() < 10 || refSolution.isEmpty()) {
                return null;
            }
            List<String> tags = new ArrayList<>();
            if (obj.containsKey("tags")) {
                JsonArray arr = obj.getJsonArray("tags");
                for (int i = 0; i < arr.size(); i++) {
                    String t = arr.getString(i).trim();
                    if (!t.isEmpty()) tags.add(t);
                }
            }
            if (tags.isEmpty()) tags.add(fallbackChapter);

            List<DraftInput> inputs = new ArrayList<>();
            JsonArray inputArr = obj.getJsonArray("inputs");
            for (int i = 0; i < inputArr.size() && i < MAX_INPUTS; i++) {
                JsonObject item = inputArr.getJsonObject(i);
                inputs.add(new DraftInput(item.getString("input", ""), item.getBoolean("visible", i < 2)));
            }
            if (inputs.size() < 2) {
                return null;
            }
            return new ProblemDraft(title, statement, tags, starterCode, refSolution, inputs);
        }
    }

    /**
     * Built-in course-aligned draft synthesizer for offline/keyless classroom operation.
     * Produces real compilable Java 21 reference solutions whose outputs are still
     * computed and verified by the Docker judge sandbox.
     * Honors teacher refinement feedback, difficulty shifts, French localization, and
     * rotates cleanly away from previously rejected drafts.
     */
    private static ProblemDraft synthesizeCourseAlignedDraft(
            String chapter,
            Difficulty difficulty,
            String idea,
            List<CourseSourceDto> sources,
            String feedback,
            String previousDraftSummary
    ) {
        StringBuilder corpus = new StringBuilder(chapter).append(' ').append(idea);
        if (sources != null) {
            for (CourseSourceDto s : sources) {
                corpus.append(' ').append(s.title()).append(' ').append(s.content());
            }
        }
        String feedbackLower = feedback != null ? feedback.toLowerCase(Locale.ROOT) : "";
        String lower = (feedbackLower + " " + corpus.toString().toLowerCase(Locale.ROOT)).trim();
        String prevLower = previousDraftSummary != null ? previousDraftSummary.toLowerCase(Locale.ROOT) : "";
        boolean preferFrench = feedbackLower.contains("français") || feedbackLower.contains("francais")
                || feedbackLower.contains("french") || feedbackLower.contains("traduire")
                || feedbackLower.contains("traduis") || feedbackLower.contains("en fr");

        StringBuilder notes = new StringBuilder();
        if (sources != null && !sources.isEmpty()) {
            String sourceList = sources.stream().map(CourseSourceDto::title).reduce((a, b) -> a + ", " + b).orElse("");
            notes.append(preferFrench ? "\n\n> **Sources du cours :** " : "\n\n> **Course sources:** ").append(sourceList);
        }
        if (!idea.isEmpty()) {
            notes.append(preferFrench ? "\n\n> **Consigne :** " : "\n\n> **Instructor focus:** ").append(idea);
        }
        if (feedback != null && !feedback.isBlank() && !feedbackLower.startsWith("reject_and_try_another")) {
            notes.append(preferFrench ? "\n\n> **Ajustement demandé :** " : "\n\n> **Refinement applied:** ").append(feedback.trim());
        }
        String ideaLine = notes.toString();

        // Build ordered pool of 8 verified Java 21 templates
        List<ProblemDraft> candidates = new ArrayList<>();
        String primaryKey = detectTopicKey(feedbackLower, lower, difficulty);
        List<String> order = buildTopicOrder(primaryKey, difficulty);
        for (String key : order) {
            candidates.add(buildTemplateDraft(key, chapter, ideaLine, preferFrench));
        }

        // If teacher rejected or wants something different, never repeat a draft already in previousDraftSummary
        boolean wantsDifferent = !prevLower.isEmpty() && (
                feedbackLower.contains("reject")
                || feedbackLower.contains("autre")
                || feedbackLower.contains("different")
                || feedbackLower.contains("différent")
                || feedbackLower.contains("pas ça")
                || feedbackLower.contains("pas ca")
                || feedbackLower.contains("change")
                || feedbackLower.contains("non")
                || feedbackLower.contains("not this")
                || feedbackLower.contains("another")
                || !feedbackLower.isEmpty()
        );

        if (wantsDifferent && !preferFrench) {
            for (ProblemDraft candidate : candidates) {
                if (!prevLower.contains(candidate.title().toLowerCase(Locale.ROOT))) {
                    return candidate;
                }
            }
        } else if (wantsDifferent && preferFrench) {
            // Allow translating the current exercise to French if user specifically asked to translate it,
            // otherwise still pick an unseen exercise when rejecting.
            boolean translateOnly = (feedbackLower.contains("traduire") || feedbackLower.contains("traduis") || feedbackLower.contains("french") || feedbackLower.contains("français") || feedbackLower.contains("francais"))
                    && !feedbackLower.contains("autre") && !feedbackLower.contains("different") && !feedbackLower.contains("reject");
            if (!translateOnly) {
                for (ProblemDraft candidate : candidates) {
                    if (!prevLower.contains(candidate.title().toLowerCase(Locale.ROOT))) {
                        return candidate;
                    }
                }
            }
        }

        return candidates.get(0);
    }

    private static String detectTopicKey(String feedbackLower, String fullLower, Difficulty difficulty) {
        // Explicit topic request in teacher feedback always takes highest priority
        String fbKey = matchExplicitTopic(feedbackLower, difficulty);
        if (fbKey != null) return fbKey;

        String corpusKey = matchExplicitTopic(fullLower, difficulty);
        if (corpusKey != null) return corpusKey;

        if (difficulty == Difficulty.HARD) return "dp_non_adjacent";
        if (difficulty == Difficulty.MEDIUM) return "array_kadane";
        return "loop_even_max";
    }

    private static String matchExplicitTopic(String text, Difficulty difficulty) {
        if (text == null || text.isBlank()) return null;
        if (text.contains("graph") || text.contains("graphe") || text.contains("bfs") || text.contains("parcours") || text.contains("chemin")) {
            return "graph_bfs";
        }
        if (text.contains("stack") || text.contains("pile") || text.contains("paren") || text.contains("bracket") || text.contains("file")) {
            return "stack_brackets";
        }
        if (text.contains("prime") || text.contains("premier") || text.contains("crible") || text.contains("sieve")) {
            return "math_primes";
        }
        if (text.contains("string") || text.contains("chaîne") || text.contains("chaine") || text.contains("vowel") || text.contains("voyelle") || text.contains("palindrom")) {
            return difficulty == Difficulty.EASY ? "string_vowels" : "string_sliding_window";
        }
        if (text.contains("dp") || text.contains("dynam") || text.contains("récurs") || text.contains("recurs")) {
            return "dp_non_adjacent";
        }
        if (text.contains("array") || text.contains("tableau") || text.contains("sorting") || text.contains("trier") || text.contains("tri ") || text.contains("kadane") || text.contains("sous-tableau")) {
            return "array_kadane";
        }
        if (text.contains("loop") || text.contains("boucle") || text.contains("pair") || text.contains("even") || text.contains("entrée") || text.contains("entree") || text.contains("sortie")) {
            return "loop_even_max";
        }
        return null;
    }

    private static List<String> buildTopicOrder(String primary, Difficulty difficulty) {
        List<String> all = difficulty == Difficulty.EASY
                ? List.of("loop_even_max", "string_vowels", "math_primes", "stack_brackets", "array_kadane", "string_sliding_window", "graph_bfs", "dp_non_adjacent")
                : difficulty == Difficulty.MEDIUM
                ? List.of("array_kadane", "stack_brackets", "string_sliding_window", "graph_bfs", "math_primes", "dp_non_adjacent", "string_vowels", "loop_even_max")
                : List.of("dp_non_adjacent", "graph_bfs", "string_sliding_window", "array_kadane", "stack_brackets", "math_primes", "string_vowels", "loop_even_max");
        List<String> ordered = new ArrayList<>();
        ordered.add(primary);
        for (String key : all) {
            if (!ordered.contains(key)) ordered.add(key);
        }
        return ordered;
    }

    private static ProblemDraft buildTemplateDraft(String key, String chapter, String ideaLine, boolean fr) {
        return switch (key) {
            case "string_vowels" -> new ProblemDraft(
                    fr ? "Compteur de voyelles et consonnes" : "Vowel & Consonant Counter",
                    (fr
                            ? "Étant donnée une ligne de texte, comptez le nombre de voyelles ASCII (`a, e, i, o, u`, insensible à la casse) et de consonnes ASCII."
                            : "Given a single line of text, count the number of ASCII vowels (`a, e, i, o, u`, case-insensitive) and ASCII consonants.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            Une seule ligne contenant une chaîne `S` (`1 <= |S| <= 10^4`).

                            ### Format de sortie
                            Affichez deux entiers séparés par un espace : `<voyelles> <consonnes>`.

                            ### Contraintes
                            - Ignorez les chiffres, espaces et signes de ponctuation.
                            """ : """

                            ### Input Format
                            A single line containing a string `S` (`1 <= |S| <= 10^4`).

                            ### Output Format
                            Print two integers separated by a single space: `<vowels> <consonants>`.

                            ### Constraints
                            - Ignore digits, spaces, and punctuation marks.
                            """),
                    List.of(chapter, "Strings"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String line = sc.hasNextLine() ? sc.nextLine() : "";
                            // Compute vowels and consonants count
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String line = sc.hasNextLine() ? sc.nextLine() : "";
                            int vowels = 0, consonants = 0;
                            for (char c : line.toLowerCase().toCharArray()) {
                                if (c >= 'a' && c <= 'z') {
                                    if ("aeiou".indexOf(c) >= 0) vowels++;
                                    else consonants++;
                                }
                            }
                            System.out.println(vowels + " " + consonants);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("CodeArena", true),
                            new DraftInput("ENSIASD Taroudant 2026!", true),
                            new DraftInput("aeiouAEIOU", false),
                            new DraftInput("12345 !!!", false),
                            new DraftInput("Algorithms and Data Structures", false)
                    )
            );
            case "string_sliding_window" -> new ProblemDraft(
                    fr ? "Plus longue sous-chaîne sans répétition" : "Longest Unique Substring Length",
                    (fr
                            ? "Étant donnée une chaîne `S`, calculez la longueur de la plus longue sous-chaîne contiguë ne contenant aucun caractère répété."
                            : "Given a string `S`, compute the length of the longest substring without repeating characters.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            Une ligne contenant la chaîne `S` (`0 <= |S| <= 10^5`).

                            ### Format de sortie
                            Affichez un seul entier : la longueur maximale d'une sous-chaîne à caractères tous distincts.
                            """ : """

                            ### Input Format
                            A single line string `S` (`0 <= |S| <= 10^5`).

                            ### Output Format
                            Print a single integer: the maximum length of a substring with all distinct characters.
                            """),
                    List.of(chapter, "Strings", "Sliding Window"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String s = sc.hasNextLine() ? sc.nextLine() : "";
                            // Compute longest substring without repeating characters
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String s = sc.hasNextLine() ? sc.nextLine() : "";
                            Map<Character, Integer> last = new HashMap<>();
                            int best = 0, left = 0;
                            for (int right = 0; right < s.length(); right++) {
                                char c = s.charAt(right);
                                if (last.containsKey(c) && last.get(c) >= left) {
                                    left = last.get(c) + 1;
                                }
                                last.put(c, right);
                                best = Math.max(best, right - left + 1);
                            }
                            System.out.println(best);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("abcabcbb", true),
                            new DraftInput("pwwkew", true),
                            new DraftInput("bbbbbb", false),
                            new DraftInput("codearena", false),
                            new DraftInput("abcdefg1234567abcdefg", false)
                    )
            );
            case "stack_brackets" -> new ProblemDraft(
                    fr ? "Validation de parenthèses équilibrées (Pile)" : "Balanced Brackets Validator",
                    (fr
                            ? "Étant donnée une chaîne contenant des délimiteurs `(`, `)`, `[`, `]`, `{`, `}`, vérifiez à l'aide d'une **pile (Stack)** si chaque ouvrant est fermé dans le bon ordre."
                            : "Given a string of brackets `(`, `)`, `[`, `]`, `{`, `}`, use a **stack** to determine whether all brackets are properly balanced and nested.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            Une ligne contenant la chaîne `S` (`1 <= |S| <= 10^5`). Les caractères autres que les délimiteurs doivent être ignorés.

                            ### Format de sortie
                            Affichez `YES` si la chaîne est équilibrée, sinon `NO`.
                            """ : """

                            ### Input Format
                            A single line containing string `S` (`1 <= |S| <= 10^5`). Ignore non-bracket characters if any.

                            ### Output Format
                            Print `YES` if the brackets are balanced, otherwise `NO`.
                            """),
                    List.of(chapter, "Stacks"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String s = sc.hasNextLine() ? sc.nextLine() : "";
                            // Use ArrayDeque<Character> as a stack and print YES or NO
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            String s = sc.hasNextLine() ? sc.nextLine() : "";
                            Deque<Character> stack = new ArrayDeque<>();
                            boolean ok = true;
                            for (char c : s.toCharArray()) {
                                if (c == '(' || c == '[' || c == '{') {
                                    stack.push(c);
                                } else if (c == ')' || c == ']' || c == '}') {
                                    if (stack.isEmpty()) { ok = false; break; }
                                    char top = stack.pop();
                                    if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) {
                                        ok = false; break;
                                    }
                                }
                            }
                            System.out.println(ok && stack.isEmpty() ? "YES" : "NO");
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("({[]})", true),
                            new DraftInput("([)]", true),
                            new DraftInput("(((())))[]{}", false),
                            new DraftInput("((()", false),
                            new DraftInput("if (a[0] == {1})", false)
                    )
            );
            case "graph_bfs" -> new ProblemDraft(
                    fr ? "Plus court chemin dans un graphe (BFS)" : "Shortest Path in Unweighted Graph (BFS)",
                    (fr
                            ? "Étant donné un graphe non orienté et non pondéré à `N` sommets (numérotés de `1` à `N`) et `M` arêtes, calculez le nombre minimal d'arêtes pour aller du sommet `1` au sommet `N` à l'aide d'un **parcours en largeur (BFS)**."
                            : "Given an unweighted undirected graph with `N` vertices (numbered `1..N`) and `M` edges, compute the minimum number of edges to reach vertex `N` from vertex `1` using **Breadth-First Search (BFS)**.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            - Première ligne : deux entiers `N` et `M` (`1 <= N <= 10^5`, `0 <= M <= 2*10^5`).
                            - Les `M` lignes suivantes : deux entiers `u v` représentant une arête entre `u` et `v`.

                            ### Format de sortie
                            Affichez la distance minimale de `1` à `N`, ou `-1` si `N` est inatteignable.
                            """ : """

                            ### Input Format
                            - First line: two integers `N` and `M` (`1 <= N <= 10^5`, `0 <= M <= 2*10^5`).
                            - Next `M` lines: two integers `u v` denoting an undirected edge between `u` and `v`.

                            ### Output Format
                            Print the shortest edge distance from vertex `1` to vertex `N`, or `-1` if unreachable.
                            """),
                    List.of(chapter, "Graphs", "BFS"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            int n = sc.nextInt();
                            int m = sc.nextInt();
                            // Build adjacency list and run BFS from 1 to n
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            int m = sc.nextInt();
                            List<List<Integer>> adj = new ArrayList<>();
                            for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
                            for (int i = 0; i < m; i++) {
                                int u = sc.nextInt();
                                int v = sc.nextInt();
                                adj.get(u).add(v);
                                adj.get(v).add(u);
                            }
                            int[] dist = new int[n + 1];
                            Arrays.fill(dist, -1);
                            Queue<Integer> q = new ArrayDeque<>();
                            dist[1] = 0;
                            q.add(1);
                            while (!q.isEmpty()) {
                                int cur = q.poll();
                                if (cur == n) break;
                                for (int nxt : adj.get(cur)) {
                                    if (dist[nxt] == -1) {
                                        dist[nxt] = dist[cur] + 1;
                                        q.add(nxt);
                                    }
                                }
                            }
                            System.out.println(dist[n]);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("4 4\n1 2\n2 3\n3 4\n1 3", true),
                            new DraftInput("4 2\n1 2\n3 4", true),
                            new DraftInput("1 0", false),
                            new DraftInput("6 6\n1 2\n2 3\n3 4\n4 6\n1 5\n5 6", false),
                            new DraftInput("5 4\n1 2\n2 3\n3 4\n4 5", false)
                    )
            );
            case "math_primes" -> new ProblemDraft(
                    fr ? "Comptage et somme des nombres premiers" : "Prime Numbers Counter & Sum",
                    (fr
                            ? "Étant donné un entier `N`, déterminez combien de **nombres premiers** sont inférieurs ou égaux à `N` ainsi que leur somme totale."
                            : "Given an integer `N`, compute how many **prime numbers** exist in the range `[2, N]` and print their total sum.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            Un entier `N` (`0 <= N <= 10^5`).

                            ### Format de sortie
                            Affichez deux entiers séparés par un espace : `<nombre_premiers> <somme_premiers>`.
                            """ : """

                            ### Input Format
                            A single integer `N` (`0 <= N <= 10^5`).

                            ### Output Format
                            Print two space-separated integers: `<prime_count> <prime_sum>`.
                            """),
                    List.of(chapter, "Math", "Loops"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            int n = sc.nextInt();
                            // Count primes <= n and compute their sum
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            if (n < 2) {
                                System.out.println("0 0");
                                return;
                            }
                            boolean[] composite = new boolean[n + 1];
                            for (int i = 2; i * i <= n; i++) {
                                if (!composite[i]) {
                                    for (int j = i * i; j <= n; j += i) composite[j] = true;
                                }
                            }
                            int count = 0;
                            long sum = 0;
                            for (int i = 2; i <= n; i++) {
                                if (!composite[i]) {
                                    count++;
                                    sum += i;
                                }
                            }
                            System.out.println(count + " " + sum);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("10", true),
                            new DraftInput("1", true),
                            new DraftInput("2", false),
                            new DraftInput("30", false),
                            new DraftInput("100", false)
                    )
            );
            case "dp_non_adjacent" -> new ProblemDraft(
                    fr ? "Somme maximale sans éléments adjacents (DP)" : "Maximum Non-Adjacent Sum",
                    (fr
                            ? "Étant donné un tableau de `N` entiers représentant des points sur une rangée, choisissez un sous-ensemble de somme maximale tel qu'**aucune paire d'éléments choisis ne soit adjacente**."
                            : "Given an array of `N` integers representing points on a row of cells, choose a subset of cells with maximum total sum such that **no two chosen cells are adjacent**.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            - Première ligne : entier `N` (`1 <= N <= 10^5`).
                            - Deuxième ligne : `N` entiers séparés par des espaces `a_1, ..., a_N`.

                            ### Format de sortie
                            Affichez un seul entier : la somme maximale possible (choisir aucun élément donne `0`).
                            """ : """

                            ### Input Format
                            - First line: integer `N` (`1 <= N <= 10^5`).
                            - Second line: `N` space-separated integers `a_1, a_2, ..., a_N` (`-10^4 <= a_i <= 10^4`).

                            ### Output Format
                            Print a single integer: the maximum possible sum (you may choose zero cells, yielding `0`).
                            """),
                    List.of(chapter, "Dynamic Programming"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            int n = sc.nextInt();
                            long[] a = new long[n];
                            for (int i = 0; i < n; i++) a[i] = sc.nextLong();
                            // Compute maximum sum with no adjacent elements
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            long prev2 = 0, prev1 = 0;
                            for (int i = 0; i < n; i++) {
                                long val = sc.nextLong();
                                long cur = Math.max(prev1, prev2 + val);
                                prev2 = prev1;
                                prev1 = cur;
                            }
                            System.out.println(prev1);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("5\n3 2 7 10 1", true),
                            new DraftInput("4\n2 1 1 2", true),
                            new DraftInput("1\n42", false),
                            new DraftInput("4\n-5 -2 -9 -1", false),
                            new DraftInput("8\n5 1 1 5 2 9 3 4", false)
                    )
            );
            case "array_kadane" -> new ProblemDraft(
                    fr ? "Sous-tableau de somme maximale (Kadane)" : "Maximum Subarray Sum (Kadane)",
                    (fr
                            ? "Étant donné un tableau de `N` entiers (positifs, nuls ou négatifs), trouvez le **sous-tableau contigu non vide** ayant la plus grande somme possible."
                            : "Given an array of `N` integers (positive, zero, or negative), find the **contiguous non-empty subarray** with the largest possible sum.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            - Première ligne : entier `N` (`1 <= N <= 10^5`).
                            - Deuxième ligne : `N` entiers `a_1, ..., a_N`.

                            ### Format de sortie
                            Affichez un seul entier : la somme maximale d'un sous-tableau contigu.
                            """ : """

                            ### Input Format
                            - First line: integer `N` (`1 <= N <= 10^5`).
                            - Second line: `N` space-separated integers `a_1, ..., a_N` (`-10^6 <= a_i <= 10^6`).

                            ### Output Format
                            Print a single integer: the maximum contiguous subarray sum.
                            """),
                    List.of(chapter, "Arrays"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            int n = sc.nextInt();
                            long[] a = new long[n];
                            for (int i = 0; i < n; i++) a[i] = sc.nextLong();
                            // Find maximum contiguous subarray sum
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            long best = Long.MIN_VALUE;
                            long current = 0;
                            for (int i = 0; i < n; i++) {
                                long x = sc.nextLong();
                                current = Math.max(x, current + x);
                                best = Math.max(best, current);
                            }
                            System.out.println(best);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("9\n-2 1 -3 4 -1 2 1 -5 4", true),
                            new DraftInput("5\n1 2 3 4 5", true),
                            new DraftInput("4\n-8 -3 -6 -2", false),
                            new DraftInput("1\n-7", false),
                            new DraftInput("7\n5 -9 6 -2 3 -1 4", false)
                    )
            );
            default -> new ProblemDraft(
                    fr ? "Somme des pairs et maximum" : "Even Sum & Maximum Filter",
                    (fr
                            ? "Étant donnés `N` entiers, calculez la **somme de tous les entiers pairs** et déterminez la **valeur maximale** de toute la séquence."
                            : "Given `N` integers, compute the **sum of all even integers** and find the **maximum value** across the entire sequence.")
                            + ideaLine
                            + (fr ? """

                            ### Format d'entrée
                            - Première ligne : entier `N` (`1 <= N <= 10^5`).
                            - Deuxième ligne : `N` entiers `a_1, ..., a_N`.

                            ### Format de sortie
                            Affichez deux entiers séparés par un espace : `<somme_pairs> <valeur_max>`.
                            """ : """

                            ### Input Format
                            - First line: integer `N` (`1 <= N <= 10^5`).
                            - Second line: `N` space-separated integers `a_1, a_2, ..., a_N` (`-10^6 <= a_i <= 10^6`).

                            ### Output Format
                            Print two space-separated integers: `<even_sum> <max_value>`.
                            """),
                    List.of(chapter, "Loops"),
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            int n = sc.nextInt();
                            // Read N integers and print: <evenSum> <maxValue>
                        }
                    }
                    """,
                    """
                    import java.util.*;

                    public class Main {
                        public static void main(String[] args) {
                            Scanner sc = new Scanner(System.in);
                            if (!sc.hasNextInt()) return;
                            int n = sc.nextInt();
                            long evenSum = 0;
                            long maxVal = Long.MIN_VALUE;
                            for (int i = 0; i < n; i++) {
                                long x = sc.nextLong();
                                if (x % 2 == 0) evenSum += x;
                                if (x > maxVal) maxVal = x;
                            }
                            System.out.println(evenSum + " " + maxVal);
                        }
                    }
                    """,
                    List.of(
                            new DraftInput("5\n4 7 2 9 6", true),
                            new DraftInput("3\n1 3 5", true),
                            new DraftInput("4\n-10 -3 -4 -1", false),
                            new DraftInput("1\n0", false),
                            new DraftInput("6\n100 -50 25 40 -12 99", false)
                    )
            );
        };
    }
}
