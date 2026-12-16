package com.codearena.dto;

import java.time.LocalDateTime;

public record ClassMemberDto(
        Long studentId,
        String username,
        String email,
        int solvedCount,
        LocalDateTime joinedAt,
        LocalDateTime lastSubmissionAt
) {
}
