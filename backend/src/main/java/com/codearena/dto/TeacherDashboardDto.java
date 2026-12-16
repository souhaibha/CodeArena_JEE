package com.codearena.dto;

import com.codearena.model.Verdict;
import java.time.LocalDateTime;
import java.util.List;

public record TeacherDashboardDto(Stats stats, List<ClassRow> classes, NeedsAttention needsAttention,
                                  List<ProblemMetric> lowestAcceptanceProblems,
                                  List<RecentSubmission> recentSubmissions) {
    public record Stats(long classes, long students, long draftProblems, long pendingProblems,
                        long publishedProblems, long changesRequestedProblems, long submissions7d,
                        Double acceptanceRate7d) { }
    public record ClassRow(Long classId, String name, String subject, long students, long problemsAssigned,
                           long submissions7d, Double acceptanceRate, String topStudent) { }
    public record ProblemAttention(Long problemId, String title, String reviewComment) { }
    public record EmptyClass(Long classId, String name) { }
    public record NeedsAttention(List<ProblemAttention> changesRequested, List<ProblemAttention> unassignedPublished,
                                 List<EmptyClass> emptyClasses) { }
    public record ProblemMetric(Long problemId, String title, long submissions, Double acceptanceRate) { }
    public record RecentSubmission(String studentUsername, String problemTitle, String language,
                                   Verdict verdict, int passedCount, int totalCount, LocalDateTime submittedAt) { }
}
