package com.codearena.dto;

import com.codearena.model.Verdict;
import java.time.LocalDateTime;
import java.util.List;

public record StudentDashboardDto(List<ClassProgress> classes, List<RecentSubmission> recentSubmissions) {
    public record ClassProgress(Long classId, String className, String subjectName, Integer myRank,
                                int myPoints, long solvedCount, long assignedCount,
                                Long nextProblemId, String nextProblemTitle, String nextProblemSlug) { }
    public record RecentSubmission(Long submissionId, Long problemId, String problemTitle, String language,
                                   Verdict verdict, int passedCount, int totalCount, LocalDateTime submittedAt) { }
}
