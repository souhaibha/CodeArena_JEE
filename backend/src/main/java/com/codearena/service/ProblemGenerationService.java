package com.codearena.service;

import com.codearena.dto.ComputeOutputsRequest;
import com.codearena.dto.ComputeOutputsResponse;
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

import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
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
    private static final int MAX_INPUTS = 30;
    private static final int MAX_SOURCE_CHARS = 65_536;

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
     * AI-assisted problem generation verified by Docker execution (Section 9.2).
     * Calls Gemini/Anthropic API when configured via environment variable, or falls back
     * to a course-aligned built-in synthesizer for offline classroom demos.
     * In ALL cases, expected outputs are exclusively computed by the Docker judge.
     */
    public GeneratedProblemDto generateProblem(GenerateProblemRequest req) {
        if ("false".equalsIgnoreCase(System.getenv("CODEARENA_AI_ENABLED"))) {
            throw new ServiceException(Response.Status.SERVICE_UNAVAILABLE, "AI problem generation is disabled by server configuration");
        }
        if (req == null || req.chapter() == null || req.chapter().isBlank()) {
            throw ServiceException.badRequest("Chapter or topic is required");
        }
        String chapter = req.chapter().trim();
        Difficulty difficulty = req.difficulty() != null ? req.difficulty() : Difficulty.EASY;
        String idea = req.idea() != null ? req.idea().trim() : "";

        ProblemDraft draft = null;
        String source = "built-in-verified";

        String geminiKey = System.getenv("GEMINI_API_KEY");
        String groqKey = System.getenv("GROQ_API_KEY");
        String anthropicKey = System.getenv("ANTHROPIC_API_KEY");

        if (geminiKey != null && !geminiKey.isBlank()) {
            draft = tryDraftWithGemini(geminiKey.trim(), chapter, difficulty, idea);
            if (draft != null) {
                source = "gemini-api";
            }
        }
        if (draft == null && groqKey != null && !groqKey.isBlank()) {
            draft = tryDraftWithGroq(groqKey.trim(), chapter, difficulty, idea);
            if (draft != null) {
                source = "groq-api";
            }
        }
        if (draft == null && anthropicKey != null && !anthropicKey.isBlank()) {
            draft = tryDraftWithAnthropic(anthropicKey.trim(), chapter, difficulty, idea);
            if (draft != null) {
                source = "anthropic-api";
            }
        }

        if (draft == null) {
            draft = synthesizeCourseAlignedDraft(chapter, difficulty, idea);
            source = "built-in-verified";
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
            if (!"built-in-verified".equals(source)) {
                LOG.log(Level.WARNING, "External AI draft (" + source + ") failed Docker judge verification; falling back to built-in synthesizer", ex);
                draft = synthesizeCourseAlignedDraft(chapter, difficulty, idea);
                source = "built-in-verified";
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

    private ProblemDraft tryDraftWithGemini(String apiKey, String chapter, Difficulty difficulty, String idea) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea);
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

    private ProblemDraft tryDraftWithGroq(String apiKey, String chapter, Difficulty difficulty, String idea) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea);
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

    private ProblemDraft tryDraftWithAnthropic(String apiKey, String chapter, Difficulty difficulty, String idea) {
        try {
            String prompt = buildAiPrompt(chapter, difficulty, idea);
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

    private static String buildAiPrompt(String chapter, Difficulty difficulty, String idea) {
        return """
                You are designing a university programming exercise for CodeArena (Java 21, stdin/stdout).
                Chapter/Topic: %s
                Difficulty: %s
                Teacher idea (optional): %s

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
                """.formatted(chapter, difficulty.name(), idea.isEmpty() ? "none" : idea, chapter);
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
     */
    private static ProblemDraft synthesizeCourseAlignedDraft(String chapter, Difficulty difficulty, String idea) {
        String lower = (chapter + " " + idea).toLowerCase(Locale.ROOT);
        String ideaLine = idea.isEmpty() ? "" : "\n\n> **Course focus:** " + idea;

        if (lower.contains("string") || lower.contains("cha") || lower.contains("text") || lower.contains("palindrom")) {
            String title = difficulty == Difficulty.EASY ? "Vowel & Consonant Counter"
                    : difficulty == Difficulty.MEDIUM ? "Run-Length String Compression"
                    : "Longest Unique Substring Length";
            if (difficulty == Difficulty.EASY) {
                return new ProblemDraft(
                        title,
                        "Given a single line of text, count the number of ASCII vowels (`a, e, i, o, u`, case-insensitive) and ASCII consonants." + ideaLine + """

                        ### Input Format
                        A single line containing a string `S` (`1 <= |S| <= 10^4`).

                        ### Output Format
                        Print two integers separated by a single space: `<vowels> <consonants>`.

                        ### Constraints
                        - Ignore digits, spaces, and punctuation marks.
                        """,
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
            }
            return new ProblemDraft(
                    title,
                    "Given a string `S`, compute the length of the longest substring without repeating characters." + ideaLine + """

                    ### Input Format
                    A single line string `S` (`0 <= |S| <= 10^5`).

                    ### Output Format
                    Print a single integer: the maximum length of a substring with all distinct characters.
                    """,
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
        }

        if (lower.contains("dp") || lower.contains("dynam") || lower.contains("hard") || difficulty == Difficulty.HARD) {
            return new ProblemDraft(
                    "Maximum Non-Adjacent Sum",
                    "Given an array of `N` integers representing points on a row of cells, choose a subset of cells with maximum total sum such that **no two chosen cells are adjacent**." + ideaLine + """

                    ### Input Format
                    - First line: integer `N` (`1 <= N <= 10^5`).
                    - Second line: `N` space-separated integers `a_1, a_2, ..., a_N` (`-10^4 <= a_i <= 10^4`).

                    ### Output Format
                    Print a single integer: the maximum possible sum (you may choose zero cells, yielding `0`).
                    """,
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
        }

        if (difficulty == Difficulty.MEDIUM || lower.contains("array") || lower.contains("tab") || lower.contains("sort") || lower.contains("tri")) {
            return new ProblemDraft(
                    "Maximum Subarray Sum (Kadane)",
                    "Given an array of `N` integers (positive, zero, or negative), find the **contiguous non-empty subarray** with the largest possible sum." + ideaLine + """

                    ### Input Format
                    - First line: integer `N` (`1 <= N <= 10^5`).
                    - Second line: `N` space-separated integers `a_1, ..., a_N` (`-10^6 <= a_i <= 10^6`).

                    ### Output Format
                    Print a single integer: the maximum contiguous subarray sum.
                    """,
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
        }

        // Default EASY course-aligned exercise (Loops, Conditions, Basic Math)
        return new ProblemDraft(
                "Even Sum & Maximum Filter",
                "Given `N` integers, compute the **sum of all even integers** and find the **maximum value** across the entire sequence." + ideaLine + """

                ### Input Format
                - First line: integer `N` (`1 <= N <= 10^5`).
                - Second line: `N` space-separated integers `a_1, a_2, ..., a_N` (`-10^6 <= a_i <= 10^6`).

                ### Output Format
                Print two space-separated integers: `<even_sum> <max_value>`.
                """,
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
    }
}
