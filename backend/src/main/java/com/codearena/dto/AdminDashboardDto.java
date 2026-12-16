package com.codearena.dto;

import java.time.LocalDateTime;
import java.util.List;

public record AdminDashboardDto(Stats stats, List<RoleCount> usersByRole, List<VerdictCount> verdictCounts24h,
                                List<ClassAttention> classesNeedingAttention,
                                List<NewRegistration> newestRegistrations) {
    public record Stats(long pendingReviews, LocalDateTime oldestPendingCreatedAt, long oldestWaitingMinutes,
                        long users, long bannedUsers, long activeClasses, long archivedClasses, long submissions24h) { }
    public record RoleCount(String role, long count, long banned) { }
    public record VerdictCount(String verdict, long count) { }
    public record ClassAttention(Long classId, String name, String teacherUsername, boolean noStudents,
                                 boolean noProblems, boolean inactiveTeacher) { }
    public record NewRegistration(Long userId, String username, String email, String role,
                                  boolean active, LocalDateTime createdAt) { }
}
