package com.codearena.dto;

import java.util.List;

public record ComputeOutputsRequest(
        String languageCode,
        String referenceSolution,
        List<String> inputs,
        Integer timeLimitMs,
        Integer memoryLimitMb
) {
}
