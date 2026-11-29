package com.codearena.judge;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DockerJudgeServiceTest {
    private final JudgeService service = new DockerJudgeService();

    @Test
    void acceptsNormalizedOutputInPositionOrder() {
        var result = judge("""
                class Main {
                    public static void main(String[] args) {
                        var input = new java.util.Scanner(System.in);
                        System.out.print(input.nextLine() + "  \\r\\n  indented\\t\\r\\n\\r\\n");
                    }
                }
                """, 2_000,
                new TestCaseData(20, 2, "second", "second\n  indented"),
                new TestCaseData(10, 1, "first", "first\n  indented"));

        assertEquals(Verdict.AC, result.verdict());
        assertEquals(2, result.passed());
        assertEquals(2, result.total());
        assertEquals(List.of(10L, 20L), result.tests().stream().map(TestOutcome::testCaseId).toList());
        assertEquals(result.tests().stream().mapToInt(TestOutcome::runtimeMs).max().orElseThrow(),
                result.maxRuntimeMs());
        assertEquals("first  \r\n  indented\t\r\n\r\n", result.tests().getFirst().outputExcerpt());
    }

    @Test
    void reportsTheFirstFailingVerdict() {
        var result = judge("""
                class Main {
                    public static void main(String[] args) {
                        String mode = new java.util.Scanner(System.in).nextLine();
                        if (mode.equals("error")) {
                            throw new IllegalStateException();
                        }
                        System.out.println("actual");
                    }
                }
                """, 2_000,
                new TestCaseData(11, 1, "wrong", "expected"),
                new TestCaseData(22, 2, "error", ""),
                new TestCaseData(33, 3, "correct", "actual"));

        assertEquals(Verdict.WA, result.verdict());
        assertEquals(1, result.passed());
        assertEquals(3, result.total());
        assertEquals(List.of(Verdict.WA, Verdict.RE, Verdict.AC),
                result.tests().stream().map(TestOutcome::verdict).toList());
    }

    @Test
    void timesOutAnInfiniteLoopAndRunsTheNextTest() {
        var result = judge("""
                class Main {
                    public static void main(String[] args) {
                        if (new java.util.Scanner(System.in).nextLine().equals("hang")) {
                            while (true) {
                            }
                        }
                        System.out.println("done");
                    }
                }
                """, 500,
                new TestCaseData(1, 1, "hang", "done"),
                new TestCaseData(2, 2, "continue", "done"));

        assertEquals(Verdict.TLE, result.verdict());
        assertEquals(List.of(Verdict.TLE, Verdict.AC),
                result.tests().stream().map(TestOutcome::verdict).toList());
    }

    @Test
    void recordsCompilerDiagnosticsWithoutRunningTests() {
        var result = judge("class Main { syntax error }", 2_000, testCase(""));
        assertEquals(Verdict.CE, result.verdict());
        assertEquals(0, result.passed());
        assertEquals(1, result.total());
        assertEquals(0, result.maxRuntimeMs());
        assertTrue(result.tests().isEmpty());
        assertTrue(result.compileOutput().contains("error:"));
    }

    @Test
    void mapsAnUncaughtExceptionToRuntimeError() {
        var result = judge("""
                class Main {
                    public static void main(String[] args) {
                        System.out.println("expected");
                        throw new IllegalStateException("submission failure");
                    }
                }
                """, 2_000, testCase("expected"));

        assertEquals(Verdict.RE, result.verdict());
        assertEquals("expected\n", result.tests().getFirst().outputExcerpt());
    }

    @Test
    void containsABoundedProcessExhaustionAttempt() {
        var result = judge("""
                import java.io.IOException;
                import java.nio.file.Files;
                import java.nio.file.Path;
                import java.util.ArrayList;

                class Main {
                    public static void main(String[] args) throws Exception {
                        Path cgroup = Path.of("/sys/fs/cgroup");
                        if (!Files.readString(cgroup.resolve("pids.max")).strip().equals("64")) {
                            throw new AssertionError("Incorrect PID limit");
                        }
                        long before = rejections(cgroup);
                        var children = new ArrayList<Process>();
                        try {
                            for (int attempt = 0; attempt < 80; attempt++) {
                                try {
                                    children.add(new ProcessBuilder("/bin/sleep", "5").start());
                                } catch (IOException denied) {
                                    if (rejections(cgroup) <= before) {
                                        throw denied;
                                    }
                                    System.out.println("pids-limit-hit");
                                    return;
                                }
                            }
                            throw new AssertionError("All 80 process starts succeeded");
                        } finally {
                            for (Process child : children) {
                                child.destroyForcibly();
                            }
                        }
                    }

                    static long rejections(Path cgroup) throws IOException {
                        for (String line : Files.readAllLines(cgroup.resolve("pids.events"))) {
                            if (line.startsWith("max ")) {
                                return Long.parseLong(line.substring(4));
                            }
                        }
                        throw new IOException("No PID rejection counter");
                    }
                }
                """, 4_000, testCase("pids-limit-hit"));

        assertEquals(Verdict.AC, result.verdict());
        assertEquals("pids-limit-hit\n", result.tests().getFirst().outputExcerpt());
    }

    @Test
    void blocksAnOutboundNetworkConnection() {
        var result = judge("""
                import java.net.InetSocketAddress;
                import java.net.Socket;
                import java.net.SocketException;

                class Main {
                    public static void main(String[] args) throws Exception {
                        try (var socket = new Socket()) {
                            socket.connect(new InetSocketAddress("192.0.2.1", 80), 1000);
                        } catch (SocketException blocked) {
                            System.out.println("network-blocked");
                            return;
                        }
                        throw new AssertionError("Outbound connection succeeded");
                    }
                }
                """, 2_000, testCase("network-blocked"));

        assertEquals(Verdict.AC, result.verdict());
        assertEquals("network-blocked\n", result.tests().getFirst().outputExcerpt());
    }

    @Test
    void truncatesExcessOutputWithoutAcceptingAMatchingPrefix() {
        String retained = "x".repeat(65_536);
        var result = judge("""
                class Main {
                    public static void main(String[] args) {
                        System.out.print("x".repeat(131_072));
                    }
                }
                """, 2_000, testCase(retained));

        assertEquals(Verdict.WA, result.verdict());
        assertEquals(retained, result.tests().getFirst().outputExcerpt());
    }

    private JudgeResult judge(String source, int timeLimitMs, TestCaseData... tests) {
        return service.judge(new JudgeRequest("java", source, List.of(tests), timeLimitMs, 256));
    }

    private static TestCaseData testCase(String expectedOutput) {
        return new TestCaseData(1, 1, "", expectedOutput);
    }
}
