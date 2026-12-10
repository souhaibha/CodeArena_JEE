package com.codearena.dto;

import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;

import java.time.LocalDateTime;

public record SubmissionCreateResponseDto(
        Long id,
        SubmissionStatus status,
        LocalDateTime createdAt
) {
    public static SubmissionCreateResponseDto from(Submission submission) {
        return new SubmissionCreateResponseDto(
                submission.getId(),
                submission.getStatus(),
                submission.getCreatedAt()
        );
    }
}
