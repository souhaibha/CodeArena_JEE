package com.codearena.judge;

import java.util.List;

public record JudgeResult(Verdict verdict, int passed, int total, int maxRuntimeMs,
                          String compileOutput, List<TestOutcome> tests) {
}
