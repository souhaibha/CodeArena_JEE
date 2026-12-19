package com.codearena.dto;

import java.util.List;

public record ComputeOutputsResponse(
        List<String> outputs,
        int runtimeMs
) {
}
