package com.codearena.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ProblemReviewRequest(
        @NotBlank(message = "A review reason is required")
        @Size(max = 500, message = "A review reason cannot exceed 500 characters")
        String reason
) {
}
