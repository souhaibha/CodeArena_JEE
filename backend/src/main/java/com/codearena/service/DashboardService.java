package com.codearena.service;

import com.codearena.dto.AdminDashboardDto;
import com.codearena.dto.StudentDashboardDto;
import com.codearena.dto.TeacherDashboardDto;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.DashboardRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ApplicationScoped
public class DashboardService {
    @Inject private DashboardRepository repository;
    private final Clock clock;

    public DashboardService() { this.clock = Clock.systemDefaultZone(); }
    public DashboardService(DashboardRepository repository, Clock clock) { this.repository = repository; this.clock = clock; }

    @Transactional
    public TeacherDashboardDto teacher(User caller) {
        requireRole(caller, Role.TEACHER);
        LocalDateTime now = LocalDateTime.now(clock), since = now.minusDays(7);
        Object[] counts = repository.teacherStats(caller.getId(), since);
        var stats = new TeacherDashboardDto.Stats(n(counts[0]), n(counts[1]), n(counts[2]), n(counts[3]), n(counts[4]),
                n(counts[5]), n(counts[6]), nullableDouble(counts[7]));
        List<TeacherDashboardDto.ClassRow> classes = repository.teacherClasses(caller.getId(), since).stream()
                .map(r -> new TeacherDashboardDto.ClassRow(l(r[0]), (String) r[1], (String) r[2], n(r[3]), n(r[4]),
                        n(r[5]), nullableDouble(r[6]), (String) r[7])).toList();
        List<TeacherDashboardDto.ProblemAttention> changed = repository.teacherChangedProblems(caller.getId()).stream()
                .map(r -> new TeacherDashboardDto.ProblemAttention(l(r[0]), (String) r[1], (String) r[2])).toList();
        List<TeacherDashboardDto.ProblemAttention> unassigned = repository.teacherUnassignedPublished(caller.getId()).stream()
                .map(r -> new TeacherDashboardDto.ProblemAttention(l(r[0]), (String) r[1], (String) r[2])).toList();
        List<TeacherDashboardDto.EmptyClass> empty = repository.teacherEmptyClasses(caller.getId()).stream()
                .map(r -> new TeacherDashboardDto.EmptyClass(l(r[0]), (String) r[1])).toList();
        List<TeacherDashboardDto.ProblemMetric> lowest = repository.teacherLowestAcceptance(caller.getId()).stream()
                .map(r -> new TeacherDashboardDto.ProblemMetric(l(r[0]), (String) r[1], n(r[2]), nullableDouble(r[3]))).toList();
        List<TeacherDashboardDto.RecentSubmission> recent = repository.teacherRecentSubmissions(caller.getId()).stream()
                .map(r -> new TeacherDashboardDto.RecentSubmission((String) r[0], (String) r[1], (String) r[2], verdict(r[3]),
                        (int)n(r[4]), (int)n(r[5]), dt(r[6]))).toList();
        return new TeacherDashboardDto(stats, classes,
                new TeacherDashboardDto.NeedsAttention(changed, unassigned, empty), lowest, recent);
    }

    @Transactional
    public AdminDashboardDto admin(User caller) {
        requireRole(caller, Role.ADMIN);
        LocalDateTime now = LocalDateTime.now(clock), since = now.minusHours(24);
        Object[] raw = repository.adminStats(since);
        LocalDateTime oldest = dt(raw[1]);
        long waiting = oldest == null ? 0 : Math.max(0, Duration.between(oldest, now).toMinutes());
        var stats = new AdminDashboardDto.Stats(n(raw[0]), oldest, waiting, n(raw[2]), n(raw[3]), n(raw[4]), n(raw[5]), n(raw[6]));
        List<AdminDashboardDto.RoleCount> roles = repository.adminUsersByRole().stream()
                .map(r -> new AdminDashboardDto.RoleCount(String.valueOf(r[0]), n(r[1]), n(r[2]))).toList();
        List<AdminDashboardDto.VerdictCount> verdicts = repository.adminVerdicts(since).stream()
                .map(r -> new AdminDashboardDto.VerdictCount(String.valueOf(r[0]), n(r[1]))).toList();
        List<AdminDashboardDto.ClassAttention> classes = repository.adminClassesNeedingAttention().stream()
                .map(r -> new AdminDashboardDto.ClassAttention(l(r[0]), (String)r[1], (String)r[2], (Boolean)r[3], (Boolean)r[4], (Boolean)r[5])).toList();
        List<AdminDashboardDto.NewRegistration> registrations = repository.adminNewestRegistrations().stream()
                .map(r -> new AdminDashboardDto.NewRegistration(l(r[0]), (String)r[1], (String)r[2], String.valueOf(r[3]),
                        (Boolean)r[4], dt(r[5]))).toList();
        return new AdminDashboardDto(stats, roles, verdicts, classes, registrations);
    }

    @Transactional
    public StudentDashboardDto student(User caller) {
        requireRole(caller, Role.STUDENT);
        Map<Long, Object[]> next = new HashMap<>();
        for (Object[] row : repository.studentNextProblems(caller.getId())) next.put(l(row[0]), row);
        List<StudentDashboardDto.ClassProgress> classes = repository.studentClassProgress(caller.getId()).stream().map(r -> {
            Object[] n = next.get(l(r[0]));
            return new StudentDashboardDto.ClassProgress(l(r[0]), (String)r[1], (String)r[2], r[3] == null ? null : (int)n(r[3]),
                    (int)n(r[4]), n(r[5]), n(r[6]), n == null ? null : l(n[1]), n == null ? null : (String)n[2], n == null ? null : (String)n[3]);
        }).toList();
        List<StudentDashboardDto.RecentSubmission> recent = repository.studentRecentSubmissions(caller.getId()).stream()
                .map(r -> new StudentDashboardDto.RecentSubmission(l(r[0]), l(r[1]), (String)r[2], (String)r[3], verdict(r[4]),
                        (int)n(r[5]), (int)n(r[6]), dt(r[7]))).toList();
        return new StudentDashboardDto(classes, recent);
    }

    private static void requireRole(User user, Role role) {
        if (user == null) throw ServiceException.unauthorized("Authentication required");
        if (user.getRole() != role) throw ServiceException.forbidden("Access denied");
    }
    private static long n(Object o) { return o == null ? 0L : ((Number)o).longValue(); }
    private static Long l(Object o) { return o == null ? null : ((Number)o).longValue(); }
    private static Double nullableDouble(Object o) { return o == null ? null : ((Number)o).doubleValue(); }
    private static LocalDateTime dt(Object o) {
        if (o instanceof LocalDateTime t) return t;
        if (o instanceof Timestamp t) return t.toLocalDateTime();
        return null;
    }
    private static Verdict verdict(Object o) {
        if (o == null) return null;
        return o instanceof Verdict v ? v : Verdict.valueOf(o.toString());
    }
}
