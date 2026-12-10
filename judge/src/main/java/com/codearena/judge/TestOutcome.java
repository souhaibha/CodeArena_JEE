package com.codearena.judge;

public record TestOutcome(long testCaseId, Verdict verdict, int runtimeMs, String outputExcerpt) {
}
