package com.codearena.dto;

import java.util.List;
import java.util.Map;

public record TeacherProgressResponse(
        List<ClassOption> classes,
        List<ChapterSummary> chapters,
        List<ProgressProblem> problems,
        List<StudentProgressRow> students
) {
    public record ClassOption(long id, String name, String subjectName) {
    }

    public record ChapterSummary(
            String name,
            int problemCount,
            int solvedCells,
            int totalCells,
            double completionRate
    ) {
    }

    public record ProgressProblem(
            long id,
            String title,
            String difficulty,
            String chapter,
            List<String> tags
    ) {
    }

    public record StudentProgressRow(
            long studentId,
            String username,
            List<String> classNames,
            int solvedCount,
            int attemptedCount,
            int totalProblems,
            Map<Long, String> cells
    ) {
    }
}
