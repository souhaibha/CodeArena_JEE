package com.codearena.service;

import com.codearena.judge.JudgeRequest;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.JudgeService;
import com.codearena.judge.TestCaseData;
import com.codearena.judge.TestOutcome;
import com.codearena.judge.Verdict;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Local subprocess judge used in managed cloud containers where
 * spawning sibling Docker containers via docker.sock is unavailable.
 * Runs real Java 21 (javac/java) and Python 3 (python3) inside an isolated temporary
 * workspace with strict compilation and per-test timeouts plus output size caps.
 */
public class LocalProcessJudgeService implements JudgeService {

    private static final int COMPILE_TIMEOUT_SECONDS = 25;
    private static final int MAX_CAPTURE_BYTES = 64 * 1024;
    private static final int MAX_EXCERPT_CHARS = 1000;
    private static final int MAX_COMPILE_CHARS = 4000;

    @Override
    public JudgeResult judge(JudgeRequest request) {
        String lang = request.languageCode() == null
                ? ""
                : request.languageCode().trim().toLowerCase(Locale.ROOT);
        if (!"java".equals(lang) && !"python".equals(lang)) {
            throw new IllegalArgumentException("Unsupported language for local judge: " + request.languageCode());
        }

        List<TestCaseData> orderedTests = request.tests().stream()
                .sorted(Comparator.comparingInt(TestCaseData::position))
                .toList();

        Path workDir = null;
        try {
            workDir = Files.createTempDirectory("codearena-local-");
            if ("java".equals(lang)) {
                Path src = workDir.resolve("Main.java");
                Files.writeString(src, request.sourceCode(), StandardCharsets.UTF_8);
                ProcessResult compile = runBounded(
                        List.of(
                                "javac",
                                "-J-Xms16m",
                                "-J-Xmx96m",
                                "-J-XX:+UseSerialGC",
                                "-J-XX:TieredStopAtLevel=1",
                                "-encoding", "UTF-8",
                                src.toString()
                        ),
                        workDir,
                        null,
                        COMPILE_TIMEOUT_SECONDS * 1000L
                );
                if (compile.timedOut() || compile.exitCode() != 0) {
                    String diag = compile.timedOut()
                            ? "Compilation timed out"
                            : truncate(compile.combinedOutput(), MAX_COMPILE_CHARS);
                    return new JudgeResult(Verdict.CE, 0, orderedTests.size(), 0, diag, List.of());
                }
            } else {
                Path src = workDir.resolve("solution.py");
                Files.writeString(src, request.sourceCode(), StandardCharsets.UTF_8);
                String pythonBin = resolvePythonBinary();
                ProcessResult check = runBounded(
                        List.of(pythonBin, "-m", "py_compile", src.toString()),
                        workDir,
                        null,
                        COMPILE_TIMEOUT_SECONDS * 1000L
                );
                if (check.timedOut() || check.exitCode() != 0) {
                    String diag = check.timedOut()
                            ? "Syntax check timed out"
                            : truncate(check.combinedOutput(), MAX_COMPILE_CHARS);
                    return new JudgeResult(Verdict.CE, 0, orderedTests.size(), 0, diag, List.of());
                }
            }

            long timeLimitMs = Math.min(Math.max(request.timeLimitMs(), 250), 10_000);
            int maxMemCap = resolveMaxMemoryMb();
            int memMb = Math.min(Math.max(request.memoryLimitMb(), 48), maxMemCap);
            List<String> runCmd = "java".equals(lang)
                    ? List.of(
                            "java",
                            "-Xms16m",
                            "-Xmx" + memMb + "m",
                            "-XX:+UseSerialGC",
                            "-XX:TieredStopAtLevel=1",
                            "-cp", workDir.toString(),
                            "Main"
                    )
                    : List.of(resolvePythonBinary(), "-I", "-B", workDir.resolve("solution.py").toString());

            List<TestOutcome> outcomes = new ArrayList<>(orderedTests.size());
            int passed = 0;
            int maxRuntimeMs = 0;
            Verdict overall = Verdict.AC;

            for (TestCaseData tc : orderedTests) {
                ProcessResult exec = runBounded(runCmd, workDir, tc.input(), timeLimitMs);
                int runtimeMs = (int) Math.min(Integer.MAX_VALUE, Math.max(1L, exec.runtimeMs()));
                if (runtimeMs > maxRuntimeMs) {
                    maxRuntimeMs = runtimeMs;
                }

                Verdict verdict;
                String excerpt;
                if (exec.timedOut()) {
                    verdict = Verdict.TLE;
                    excerpt = "";
                } else if (exec.exitCode() != 0) {
                    verdict = Verdict.RE;
                    excerpt = truncate(exec.stderr().isBlank() ? exec.stdout() : exec.stderr(), MAX_EXCERPT_CHARS);
                } else if (!exec.stdoutTruncated() && matches(exec.stdout(), tc.expectedOutput())) {
                    verdict = Verdict.AC;
                    passed++;
                    excerpt = truncate(exec.stdout(), MAX_EXCERPT_CHARS);
                } else {
                    verdict = Verdict.WA;
                    excerpt = truncate(exec.stdout(), MAX_EXCERPT_CHARS);
                }

                if (overall == Verdict.AC && verdict != Verdict.AC) {
                    overall = verdict;
                }
                outcomes.add(new TestOutcome(tc.id(), verdict, runtimeMs, excerpt));
            }

            return new JudgeResult(overall, passed, orderedTests.size(), maxRuntimeMs, "", outcomes);
        } catch (IOException e) {
            throw new IllegalStateException("Local judge execution failed", e);
        } finally {
            deleteQuietly(workDir);
        }
    }

    private static int resolveMaxMemoryMb() {
        String configured = System.getenv("CODEARENA_LOCAL_MAX_MEM_MB");
        if (configured != null && !configured.isBlank()) {
            try {
                int parsed = Integer.parseInt(configured.trim());
                if (parsed >= 48 && parsed <= 512) {
                    return parsed;
                }
            } catch (NumberFormatException ignored) {
            }
        }
        return 128;
    }

    private static String resolvePythonBinary() {
        String configured = System.getenv("CODEARENA_PYTHON_BIN");
        if (configured != null && !configured.isBlank()) {
            return configured.trim();
        }
        String os = System.getProperty("os.name", "").toLowerCase(Locale.ROOT);
        return os.contains("win") ? "python" : "python3";
    }

    private static ProcessResult runBounded(
            List<String> command,
            Path workDir,
            String stdinText,
            long timeoutMs
    ) throws IOException {
        ProcessBuilder pb = new ProcessBuilder(command);
        pb.directory(workDir.toFile());
        // Strip host secrets (DATABASE_URL, API keys) from untrusted student code environment
        pb.environment().keySet().removeIf(key -> {
            String upper = key.toUpperCase(Locale.ROOT);
            return upper.contains("DATABASE") || upper.contains("JDBC")
                    || upper.startsWith("DB_")
                    || upper.contains("API_KEY") || upper.contains("SECRET")
                    || upper.contains("TOKEN") || upper.contains("PASSWORD")
                    || upper.startsWith("CODEARENA_");
        });

        long startNanos = System.nanoTime();
        Process proc = pb.start();

        StreamCapture outCapture = new StreamCapture(proc.getInputStream());
        StreamCapture errCapture = new StreamCapture(proc.getErrorStream());
        Thread outThread = Thread.ofVirtual().start(outCapture);
        Thread errThread = Thread.ofVirtual().start(errCapture);

        try (OutputStream stdin = proc.getOutputStream()) {
            if (stdinText != null && !stdinText.isEmpty()) {
                stdin.write(stdinText.getBytes(StandardCharsets.UTF_8));
                stdin.flush();
            }
        } catch (IOException ignored) {
            // Process may exit before reading all stdin
        }

        boolean finished;
        try {
            finished = proc.waitFor(timeoutMs, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            killTree(proc);
            throw new IOException("Local judge interrupted", e);
        }

        long elapsedMs = (System.nanoTime() - startNanos) / 1_000_000L;
        if (!finished) {
            killTree(proc);
            joinQuietly(outThread);
            joinQuietly(errThread);
            return new ProcessResult(-1, true, elapsedMs, outCapture.text(), errCapture.text(), outCapture.truncated());
        }

        joinQuietly(outThread);
        joinQuietly(errThread);
        return new ProcessResult(proc.exitValue(), false, elapsedMs, outCapture.text(), errCapture.text(), outCapture.truncated());
    }

    private static void killTree(Process proc) {
        try {
            proc.descendants().forEach(ProcessHandle::destroyForcibly);
        } catch (Exception ignored) {
        }
        proc.destroyForcibly();
        try {
            proc.waitFor(2, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static void joinQuietly(Thread t) {
        try {
            t.join(1500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static void deleteQuietly(Path dir) {
        if (dir == null || !Files.exists(dir)) return;
        try (Stream<Path> walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder()).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }
    }

    static boolean matches(String actual, String expected) {
        return normalize(actual).equals(normalize(expected));
    }

    private static String normalize(String output) {
        if (output == null) return "";
        String lineEndings = output.replace("\r\n", "\n").replace('\r', '\n');
        return Arrays.stream(lineEndings.split("\n", -1))
                .map(String::stripTrailing)
                .collect(Collectors.joining("\n"))
                .stripTrailing();
    }

    private static String truncate(String raw, int maxChars) {
        if (raw == null) return "";
        String trimmed = raw.stripTrailing();
        return trimmed.length() <= maxChars ? trimmed : trimmed.substring(0, maxChars);
    }

    private record ProcessResult(
            int exitCode,
            boolean timedOut,
            long runtimeMs,
            String stdout,
            String stderr,
            boolean stdoutTruncated
    ) {
        String combinedOutput() {
            if (!stderr.isBlank() && !stdout.isBlank()) {
                return stdout + "\n" + stderr;
            }
            return !stderr.isBlank() ? stderr : stdout;
        }
    }

    private static final class StreamCapture implements Runnable {
        private final InputStream stream;
        private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        private volatile boolean truncated;

        StreamCapture(InputStream stream) {
            this.stream = stream;
        }

        @Override
        public void run() {
            byte[] chunk = new byte[4096];
            int total = 0;
            try (InputStream in = stream) {
                int read;
                while ((read = in.read(chunk)) != -1) {
                    if (total < MAX_CAPTURE_BYTES) {
                        int allow = Math.min(read, MAX_CAPTURE_BYTES - total);
                        buffer.write(chunk, 0, allow);
                        total += allow;
                        if (allow < read) {
                            truncated = true;
                        }
                    } else {
                        truncated = true;
                    }
                }
            } catch (IOException ignored) {
            }
        }

        String text() {
            return buffer.toString(StandardCharsets.UTF_8);
        }

        boolean truncated() {
            return truncated;
        }
    }
}
