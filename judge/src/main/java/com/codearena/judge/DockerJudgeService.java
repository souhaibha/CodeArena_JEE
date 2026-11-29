package com.codearena.judge;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

public final class DockerJudgeService implements JudgeService {
    private static final int MAX_MEMORY_MB = 256;
    private static final long MAX_SUBMISSION_MS = TimeUnit.MINUTES.toMillis(5);
    private static final long STARTUP_ALLOWANCE_MS = 30_000;
    private static final long PER_TEST_ALLOWANCE_MS = 2_000;

    @Override
    public JudgeResult judge(JudgeRequest request) {
        Objects.requireNonNull(request, "request");
        var language = LanguageConfig.forCode(request.languageCode());
        if (request.timeLimitMs() <= 0 || request.memoryLimitMb() <= 0) {
            throw new IllegalArgumentException("Time and memory limits must be positive");
        }

        var tests = List.copyOf(request.tests()).stream()
                .sorted(Comparator.comparingInt(TestCaseData::position))
                .toList();
        for (TestCaseData test : tests) {
            Objects.requireNonNull(test.expectedOutput(), "expectedOutput");
        }

        try (var workspace = new Workspace(Files.createTempDirectory("codearena-judge-"))) {
            Path payload = prepareInput(workspace.path(), language, request.sourceCode(), tests);
            return run(language, request, tests, payload);
        } catch (IOException e) {
            throw new IllegalStateException("Could not prepare, run, or clean up the Docker judge", e);
        }
    }

    private static Path prepareInput(Path workspace, LanguageConfig language, String sourceCode,
                                     List<TestCaseData> tests) throws IOException {
        Path source = workspace.resolve(language.sourceFile());
        Files.writeString(source, sourceCode, StandardCharsets.UTF_8);
        Path inputs = Files.createDirectory(workspace.resolve("tests"));
        Path payload = workspace.resolve("submission.txt");
        try (var commandInput = Files.newOutputStream(payload)) {
            writeEncodedFile(source, commandInput);
            for (int index = 0; index < tests.size(); index++) {
                Path testInput = inputs.resolve((index + 1) + ".in");
                Files.writeString(testInput, tests.get(index).input(), StandardCharsets.UTF_8);
                writeEncodedFile(testInput, commandInput);
            }
        }
        return payload;
    }

    private static void writeEncodedFile(Path file, OutputStream output) throws IOException {
        output.write(Base64.getEncoder().encode(Files.readAllBytes(file)));
        output.write('\n');
    }

    private static JudgeResult run(LanguageConfig language, JudgeRequest request,
                                   List<TestCaseData> tests, Path payload) throws IOException {
        String container = "codearena-judge-" + UUID.randomUUID();
        String memory = Math.min(request.memoryLimitMb(), MAX_MEMORY_MB) + "m";
        var process = new ProcessBuilder(
                "docker", "run", "--rm", "--interactive", "--init", "--pull=never",
                "--name", container, "--network", "none", "--memory", memory,
                "--memory-swap", memory, "--cpus", "1", "--pids-limit", "64",
                "--read-only", "--tmpfs", "/tmp:rw,size=64m", "--user", "1000:1000",
                "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--log-driver", "none",
                "--entrypoint", language.entrypoint(), language.image(), Integer.toString(request.timeLimitMs()))
                .redirectInput(payload.toFile())
                .start();

        var result = new FutureTask<>(() -> RunnerOutput.parse(process.getInputStream(), tests));
        var diagnostics = new FutureTask<>(() -> readDiagnostics(process.getErrorStream()));
        Thread.startVirtualThread(result);
        Thread.startVirtualThread(diagnostics);

        long budget = Math.min(MAX_SUBMISSION_MS, STARTUP_ALLOWANCE_MS
                + tests.size() * (request.timeLimitMs() + PER_TEST_ALLOWANCE_MS));
        try {
            if (!process.waitFor(budget, TimeUnit.MILLISECONDS)) {
                var timeout = new IOException("Docker judge exceeded its overall deadline of " + budget + " ms");
                stop(process, container, timeout);
                throw timeout;
            }
            if (process.exitValue() != 0) {
                throw new IOException("Docker runner exited with code " + process.exitValue()
                        + ": " + diagnostics.get(3, TimeUnit.SECONDS).strip());
            }
            return result.get(3, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            try {
                stop(process, container, e);
            } finally {
                Thread.currentThread().interrupt();
            }
            throw new IOException("Docker judge was interrupted", e);
        } catch (ExecutionException | TimeoutException e) {
            throw new IOException("Could not read a complete result from the Docker runner", e);
        } finally {
            result.cancel(true);
            diagnostics.cancel(true);
            process.destroy();
        }
    }

    private static String readDiagnostics(InputStream stream) throws IOException {
        try (stream) {
            byte[] prefix = stream.readNBytes(8192);
            stream.transferTo(OutputStream.nullOutputStream());
            return new String(prefix, StandardCharsets.UTF_8);
        }
    }

    private static void stop(Process process, String container, Exception failure) {
        process.destroyForcibly();
        // Kill by name even if the attached CLI has already exited.
        for (List<String> command : List.of(
                List.of("docker", "kill", container),
                List.of("docker", "rm", "-f", container))) {
            try {
                var cleanup = new ProcessBuilder(command)
                        .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                        .redirectError(ProcessBuilder.Redirect.DISCARD)
                        .start();
                if (!cleanup.waitFor(5, TimeUnit.SECONDS)) {
                    cleanup.destroyForcibly();
                    failure.addSuppressed(new IOException("Docker cleanup timed out for " + container));
                }
            } catch (IOException e) {
                failure.addSuppressed(e);
            } catch (InterruptedException e) {
                failure.addSuppressed(e);
                Thread.currentThread().interrupt();
            }
        }
    }

    private record Workspace(Path path) implements AutoCloseable {
        @Override
        public void close() throws IOException {
            // The default traversal does not follow symbolic links.
            Files.walkFileTree(path, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    Files.delete(file);
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult postVisitDirectory(Path directory, IOException error) throws IOException {
                    if (error != null) {
                        throw error;
                    }
                    Files.delete(directory);
                    return FileVisitResult.CONTINUE;
                }
            });
        }
    }
}
