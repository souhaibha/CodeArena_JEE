package com.codearena.dto;

import com.codearena.model.ClassProblem;
import com.codearena.model.Difficulty;

import java.time.LocalDateTime;

public record ClassProblemDto(Long problemId, String title, String slug, Difficulty difficulty,
                              short points, LocalDateTime assignedAt, String assignedByUsername,
                              long submissionCount, Double acceptanceRate) {
    public static ClassProblemDto from(ClassProblem assignment, long submissions, long accepted) {
        Double rate = submissions == 0 ? null : accepted * 100.0 / submissions;
        var problem = assignment.getProblem();
        return new ClassProblemDto(problem.getId(), problem.getTitle(), problem.getSlug(), problem.getDifficulty(),
                problem.getPoints(), assignment.getAssignedAt(), assignment.getAssignedBy().getUsername(), submissions, rate);
    }
}
