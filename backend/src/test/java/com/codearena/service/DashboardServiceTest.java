package com.codearena.service;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.DashboardRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class DashboardServiceTest {
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-16T12:00:00Z"), ZoneOffset.UTC);

    @Test void teacherDashboardMapsExactAggregatesAndClassRows() {
        DashboardRepository repository = mock(DashboardRepository.class);
        User teacher = user(1L, Role.TEACHER);
        when(repository.teacherStats(eq(1L), any())).thenReturn(new Object[]{2L, 3L, 1L, 2L, 4L, 1L, 7L, 50.0});
        when(repository.teacherClasses(eq(1L), any())).thenReturn(List.<Object[]>of(
                new Object[]{10L, "Algebra", "Math", 3L, 2L, 7L, 50.0, "alice"}));
        when(repository.teacherChangedProblems(1L)).thenReturn(List.<Object[]>of(new Object[]{5L, "Review", "Fix tests"}));
        when(repository.teacherUnassignedPublished(1L)).thenReturn(List.of());
        when(repository.teacherEmptyClasses(1L)).thenReturn(List.of());
        when(repository.teacherLowestAcceptance(1L)).thenReturn(List.<Object[]>of(new Object[]{6L, "Hard", 5L, 20.0}));
        when(repository.teacherRecentSubmissions(1L)).thenReturn(List.of());

        var dashboard = new DashboardService(repository, CLOCK).teacher(teacher);

        assertEquals(2, dashboard.stats().classes());
        assertEquals(3, dashboard.stats().students());
        assertEquals(7, dashboard.stats().submissions7d());
        assertEquals(50.0, dashboard.stats().acceptanceRate7d());
        assertEquals("alice", dashboard.classes().get(0).topStudent());
        assertEquals(2, dashboard.classes().get(0).problemsAssigned());
        assertEquals("Fix tests", dashboard.needsAttention().changesRequested().get(0).reviewComment());
        assertEquals(5, dashboard.lowestAcceptanceProblems().get(0).submissions());
        verify(repository).teacherStats(eq(1L), eq(LocalDateTime.of(2026, 12, 9, 12, 0)));
    }

    @Test void adminDashboardReportsWaitAgeAndStudentDashboardReportsClassProgress() {
        DashboardRepository repository = mock(DashboardRepository.class);
        User admin = user(2L, Role.ADMIN);
        LocalDateTime oldest = LocalDateTime.of(2026, 12, 16, 10, 30);
        when(repository.adminStats(any())).thenReturn(new Object[]{2L, oldest, 20L, 1L, 3L, 4L, 6L});
        when(repository.adminUsersByRole()).thenReturn(List.of());
        when(repository.adminVerdicts(any())).thenReturn(List.of());
        when(repository.adminClassesNeedingAttention()).thenReturn(List.of());
        when(repository.adminNewestRegistrations()).thenReturn(List.of());
        var adminDashboard = new DashboardService(repository, CLOCK).admin(admin);
        assertEquals(90, adminDashboard.stats().oldestWaitingMinutes());
        assertEquals(1, adminDashboard.stats().bannedUsers());

        User student = user(3L, Role.STUDENT);
        when(repository.studentClassProgress(3L)).thenReturn(List.<Object[]>of(
                new Object[]{10L, "Algebra", "Math", 2L, 40L, 1L, 3L}));
        when(repository.studentNextProblems(3L)).thenReturn(List.<Object[]>of(new Object[]{10L, 99L, "Fractions", "fractions"}));
        when(repository.studentRecentSubmissions(3L)).thenReturn(List.of());
        var studentDashboard = new DashboardService(repository, CLOCK).student(student);
        var progress = studentDashboard.classes().get(0);
        assertEquals(2, progress.myRank());
        assertEquals(40, progress.myPoints());
        assertEquals(1, progress.solvedCount());
        assertEquals(3, progress.assignedCount());
        assertEquals("fractions", progress.nextProblemSlug());
    }

    @Test void dashboardServicesRejectWrongRoles() {
        var service = new DashboardService(mock(DashboardRepository.class), CLOCK);
        assertEquals(403, assertThrows(ServiceException.class, () -> service.teacher(user(1L, Role.STUDENT))).getStatus().getStatusCode());
        assertEquals(403, assertThrows(ServiceException.class, () -> service.admin(user(1L, Role.TEACHER))).getStatus().getStatusCode());
        assertEquals(403, assertThrows(ServiceException.class, () -> service.student(user(1L, Role.ADMIN))).getStatus().getStatusCode());
    }

    private static User user(Long id, Role role) { User user = new User(); user.setId(id); user.setRole(role); return user; }
}
