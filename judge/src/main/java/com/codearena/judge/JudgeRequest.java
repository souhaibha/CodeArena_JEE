package com.codearena.judge;

import java.util.List;

public record JudgeRequest(String languageCode, String sourceCode, List<TestCaseData> tests,
                           int timeLimitMs, int memoryLimitMb) {
}
