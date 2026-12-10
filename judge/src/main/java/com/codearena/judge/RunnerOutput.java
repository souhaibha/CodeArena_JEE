package com.codearena.judge;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.regex.Pattern;

final class RunnerOutput {
    private static final int MAX_OUTPUT_BYTES = 65_536;
    private static final int MAX_LINE_BYTES = ((MAX_OUTPUT_BYTES + 2) / 3) * 4;
    private static final Pattern TEST_HEADER = Pattern.compile("TEST ([0-9]{1,3}) ([0-9]{1,10}) ([01])");

    private RunnerOutput() {
    }

    static JudgeResult parse(InputStream stdout, List<TestCaseData> tests) throws IOException {
        try (var input = new BufferedInputStream(stdout)) {
            String header = readLine(input);
            if ("CE".equals(header)) {
                String diagnostics = readOutput(input);
                requireEnd(input);
                return new JudgeResult(Verdict.CE, 0, tests.size(), 0, diagnostics, List.of());
            }

            var outcomes = new ArrayList<TestOutcome>();
            for (TestCaseData test : tests) {
                var fields = TEST_HEADER.matcher(header);
                if (!fields.matches()) {
                    throw new IOException("Missing test status for test " + test.id());
                }
                int exit = Integer.parseInt(fields.group(1));
                long measured = Long.parseLong(fields.group(2));
                if (exit > 255 || measured > Integer.MAX_VALUE) {
                    throw new IOException("Invalid status for test " + test.id());
                }
                String output = readOutput(input);
                boolean truncated = "1".equals(fields.group(3));
                Verdict verdict = VerdictMapper.forTest(exit, output, test.expectedOutput(), truncated);
                outcomes.add(new TestOutcome(test.id(), verdict, (int) measured, output));
                header = readLine(input);
            }
            if (!"DONE".equals(header)) {
                throw new IOException("Missing runner completion marker");
            }
            requireEnd(input);
            return VerdictMapper.summarize(outcomes);
        }
    }

    private static String readOutput(InputStream input) throws IOException {
        byte[] bytes = Base64.getDecoder().decode(readLine(input));
        if (bytes.length > MAX_OUTPUT_BYTES) {
            throw new IOException("Runner output exceeds 64 KiB");
        }
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static String readLine(InputStream input) throws IOException {
        var line = new ByteArrayOutputStream();
        for (int next = input.read(); next != '\n'; next = input.read()) {
            if (next < 0) {
                throw new IOException("Runner output ended before completing a line");
            }
            if (line.size() == MAX_LINE_BYTES) {
                throw new IOException("Runner output line exceeds its size limit");
            }
            line.write(next);
        }
        return line.toString(StandardCharsets.US_ASCII);
    }

    private static void requireEnd(InputStream input) throws IOException {
        if (input.read() != -1) {
            throw new IOException("Unexpected data after runner completion");
        }
    }
}
