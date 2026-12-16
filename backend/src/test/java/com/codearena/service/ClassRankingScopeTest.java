package com.codearena.service;

import com.codearena.dto.RankingResponseDto;
import com.codearena.model.ClassMember;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ClassRepository;
import com.codearena.repository.UserProblemProgressRepository;
import com.codearena.repository.UserProblemProgressRepository.ActiveStudent;
import com.codearena.repository.UserProblemProgressRepository.SolvedProblemRow;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class ClassRankingScopeTest {

    @Test
    void removedMemberAndDeactivatedStudentAreExcluded() {
        Fixture f = new Fixture();
        User activeA = user(1, "active-a", true);
        User activeB = user(2, "active-b", true);
        User deactivated = user(3, "inactive", false);
        f.addToClass(101L, activeA, activeB, deactivated);
        f.progress.active(activeA, activeB);
        f.assign(101L, 1L);
        f.progress.solved(1L, 1L, 3, at(10));
        f.progress.solved(2L, 1L, 2, at(20));
        f.progress.solved(3L, 1L, 5, at(5));

        f.classesService.removeMember(f.teacher, 101L, 2L);
        RankingResponseDto result = f.ranking.getRanking(f.teacher, 101L);

        assertEquals(List.of("active-a"), result.entries().stream().map(e -> e.username()).toList());
        assertEquals(1, result.totalUsers());
    }

    @Test
    void studentEnrolledInTwoClassesAppearsInEachScopedRanking() {
        Fixture f = new Fixture();
        User shared = user(1, "shared", true);
        User onlyA = user(2, "only-a", true);
        User onlyB = user(3, "only-b", true);
        f.addToClass(101L, shared, onlyA);
        f.addToClass(102L, shared, onlyB);
        f.progress.active(shared, onlyA, onlyB);
        f.assign(101L, 1L);
        f.assign(102L, 2L);
        f.progress.solved(1L, 1L, 2, at(1));
        f.progress.solved(1L, 2L, 3, at(2));
        f.progress.solved(2L, 1L, 1, at(3));
        f.progress.solved(3L, 2L, 1, at(4));

        RankingResponseDto rankA = f.ranking.getRanking(f.teacher, 101L);
        RankingResponseDto rankB = f.ranking.getRanking(f.teacher, 102L);

        assertEquals(List.of("shared", "only-a"), rankA.entries().stream().map(e -> e.username()).toList());
        assertEquals(List.of("shared", "only-b"), rankB.entries().stream().map(e -> e.username()).toList());
        assertEquals(2, rankA.totalUsers());
        assertEquals(2, rankB.totalUsers());
    }

    @Test
    void teacherPaginationAndUsernameSearchReturnRequestedSlice() {
        Fixture f = new Fixture();
        List<User> users = new ArrayList<>();
        for (int i = 0; i < 60; i++) users.add(user(1000 + i, "user%03d".formatted(i), true));
        f.addToClass(101L, users.toArray(User[]::new));
        f.progress.active(users.toArray(User[]::new));
        f.assign(101L, 1L);

        RankingResponseDto secondPage = f.ranking.getRanking(f.teacher, 101L, 1, null);
        RankingResponseDto matching = f.ranking.getRanking(f.teacher, 101L, 0, "USER05");

        assertEquals(10, secondPage.entries().size());
        assertEquals("user050", secondPage.entries().get(0).username());
        assertEquals("user059", secondPage.entries().get(9).username());
        assertEquals(50, secondPage.pageSize());
        assertEquals(2, secondPage.totalPages());
        assertEquals(60, secondPage.totalUsers());
        assertEquals(10, matching.entries().size());
        assertTrue(matching.entries().stream().allMatch(e -> e.username().startsWith("user05")));
    }

    @Test
    void tiesShareCompetitionRankAndEarlierLastSolveBreaksPointTies() {
        Fixture f = new Fixture();
        User first = user(1, "first", true);
        User second = user(2, "second", true);
        User tied = user(3, "tied", true);
        User fourth = user(4, "fourth", true);
        f.addToClass(101L, first, second, tied, fourth);
        f.progress.active(first, second, tied, fourth);
        f.assign(101L, 1L);
        f.progress.solved(1L, 1L, 3, at(5));
        f.progress.solved(2L, 1L, 2, at(10));
        f.progress.solved(3L, 1L, 2, at(10));
        f.progress.solved(4L, 1L, 1, at(15));

        RankingResponseDto result = f.ranking.getRanking(f.teacher, 101L);

        assertEquals(List.of("first", "second", "tied", "fourth"),
                result.entries().stream().map(e -> e.username()).toList());
        assertEquals(List.of(1, 2, 2, 4), result.entries().stream().map(e -> e.rank()).toList());
    }

    private static LocalDateTime at(int minute) {
        return LocalDateTime.of(2026, 12, 15, 10, minute);
    }

    private static User user(long id, String name, boolean active) {
        User user = new User(name, name + "@example.test", "hash", Role.STUDENT);
        user.setId(id);
        user.setActive(active);
        return user;
    }

    private static final class Fixture {
        final User teacher = new User("owner", "owner@example.test", "hash", Role.TEACHER);
        final InMemoryClasses classes = new InMemoryClasses();
        final InMemoryMembers members = new InMemoryMembers();
        final InMemoryAssignments assignments = new InMemoryAssignments();
        final InMemoryProgress progress = new InMemoryProgress();
        final ClassService classesService;
        final RankingService ranking;

        Fixture() {
            teacher.setId(50L);
            classes.add(101L, teacher);
            classes.add(102L, teacher);
            classesService = new ClassService(classes, members, null, null, null, new JoinCodeGenerator());
            ranking = new RankingService(progress, classesService, members, assignments);
        }

        void addToClass(Long classId, User... students) {
            for (User student : students) members.add(classes.values.get(classId), student);
        }

        void assign(Long classId, Long... problemIds) {
            assignments.values.put(classId, List.of(problemIds));
        }
    }

    private static final class InMemoryAssignments extends ClassProblemRepository {
        private final Map<Long, List<Long>> values = new HashMap<>();
        @Override public List<Long> findProblemIdsByClassId(Long classId) { return values.getOrDefault(classId, List.of()); }
    }

    private static final class InMemoryClasses extends ClassRepository {
        private final Map<Long, SchoolClass> values = new LinkedHashMap<>();

        void add(Long id, User teacher) {
            Subject subject = new Subject("Subject " + id);
            subject.setId(id);
            SchoolClass value = new SchoolClass("Class " + id, subject, teacher, "CODE" + id);
            value.setId(id);
            values.put(id, value);
        }

        @Override
        public Optional<SchoolClass> findByIdWithDetails(Long id) {
            return Optional.ofNullable(values.get(id));
        }
    }

    private static final class InMemoryMembers extends ClassMemberRepository {
        private final Map<Long, List<ClassMember>> values = new HashMap<>();

        void add(SchoolClass schoolClass, User student) {
            values.computeIfAbsent(schoolClass.getId(), ignored -> new ArrayList<>())
                    .add(new ClassMember(schoolClass, student));
        }

        @Override
        public boolean existsByClassIdAndStudentId(Long classId, Long studentId) {
            return values.getOrDefault(classId, List.of()).stream()
                    .anyMatch(m -> m.getStudent().getId().equals(studentId));
        }

        @Override
        public List<ClassMember> findByClassIdWithStudent(Long classId) {
            return List.copyOf(values.getOrDefault(classId, List.of()));
        }

        @Override
        public long countByClassId(Long classId) {
            return values.getOrDefault(classId, List.of()).size();
        }

        @Override
        public boolean deleteByClassIdAndStudentId(Long classId, Long studentId) {
            return values.getOrDefault(classId, List.of()).removeIf(m -> m.getStudent().getId().equals(studentId));
        }
    }

    private static final class InMemoryProgress extends UserProblemProgressRepository {
        private final List<ActiveStudent> active = new ArrayList<>();
        private final List<SolvedProblemRow> solved = new ArrayList<>();

        void active(User... students) {
            for (User student : students) if (student.isActive()) active.add(new ActiveStudent(student.getId(), student.getUsername()));
        }

        void solved(Long userId, Long problemId, int points, LocalDateTime time) {
            solved.add(new SolvedProblemRow(userId, problemId, points, time));
        }

        @Override
        public List<ActiveStudent> findActiveStudents() {
            return active;
        }

        @Override
        public List<SolvedProblemRow> findSolvedRowsForActiveStudents() {
            return solved;
        }
    }
}
