package com.codearena.dto;

import java.time.LocalDateTime;

public record ClassDto(
        Long id,
        String name,
        Long subjectId,
        String subjectName,
        Long teacherId,
        String teacherUsername,
        String joinCode,
        boolean archived,
        long studentCount,
        LocalDateTime createdAt
) {
}
