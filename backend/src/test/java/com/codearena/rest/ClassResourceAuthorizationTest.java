package com.codearena.rest;

import com.codearena.auth.filter.DenyByDefaultFeature;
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
import com.codearena.service.ClassService;
import com.codearena.service.CurrentUserService;
import com.codearena.service.JoinCodeGenerator;
import com.codearena.service.RankingService;
import com.codearena.service.ServiceException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class ClassResourceAuthorizationTest {
    private static final long CLASS_ID = 700L;

    @Test
    void teacherCannotGetMembersRemoveOrRankAnotherTeachersClass() throws Exception {
        User teacherA = user(90, "teacher-a", Role.TEACHER);
        Fixture f = new Fixture(teacherA);

        assertForbidden(() -> f.classResource.getClass(CLASS_ID, null));
        assertForbidden(() -> f.classResource.listMembers(CLASS_ID, null));
        assertForbidden(() -> f.classResource.removeMember(CLASS_ID, 1L, null));
        assertForbidden(() -> f.rankingResource.getRanking(CLASS_ID, 0, null, null));
    }

    @Test
    void nonmemberIsForbiddenAndMemberGetsTopTenPrivateRankWithoutEmails() throws Exception {
        User outsider = user(99, "outsider", Role.STUDENT);
        Fixture outside = new Fixture(outsider);
        assertForbidden(() -> outside.rankingResource.getRanking(CLASS_ID, 0, null, null));

        User member = outside.students.get(11);
        Fixture inside = new Fixture(member);
        RankingResponseDto response = inside.rankingResource.getRanking(CLASS_ID, 0, null, null);
        assertEquals(10, response.entries().size());
        assertEquals(12, response.myRank());
        assertFalse(response.toString().contains("@example.test"));
        assertTrue(response.entries().stream().noneMatch(e -> e.username().contains("@")));
    }

    @Test
    void teacherNeedsClassIdWhileAdminCanRequestGlobalRanking() throws Exception {
        Fixture teacher = new Fixture(user(90, "teacher-a", Role.TEACHER));
        ServiceException missingClass = assertThrows(ServiceException.class,
                () -> teacher.rankingResource.getRanking(null, 0, null, null));
        assertEquals(400, missingClass.getStatus().getStatusCode());

        Fixture admin = new Fixture(user(91, "admin", Role.ADMIN));
        RankingResponseDto global = admin.rankingResource.getRanking(null, 0, null, null);
        assertEquals(12, global.totalUsers());
        assertEquals(12, global.entries().size());
    }

    @Test
    void eachNewReadAndRemovalResourceMethodHasAnExplicitSecurityAnnotation() throws Exception {
        assertAnnotated(ClassResource.class, "getClass", Long.class, HttpServletRequest.class);
        assertAnnotated(ClassResource.class, "listMembers", Long.class, HttpServletRequest.class);
        assertAnnotated(ClassResource.class, "removeMember", Long.class, Long.class, HttpServletRequest.class);
        assertAnnotated(RankingResource.class, "getRanking", Long.class, Integer.class, String.class,
                HttpServletRequest.class);
        assertTrue(ClassResource.class.getMethod("getClass", Long.class, HttpServletRequest.class)
                .isAnnotationPresent(GET.class));
        assertTrue(ClassResource.class.getMethod("removeMember", Long.class, Long.class, HttpServletRequest.class)
                .isAnnotationPresent(DELETE.class));
    }

    private static void assertAnnotated(Class<?> resource, String methodName, Class<?>... args) throws Exception {
        Method method = resource.getDeclaredMethod(methodName, args);
        assertTrue(DenyByDefaultFeature.hasSecurityAnnotation(resource, method), methodName);
    }

    private static void assertForbidden(ThrowingCall call) throws Exception {
        ServiceException exception = assertThrows(ServiceException.class, call::run);
        assertEquals(403, exception.getStatus().getStatusCode());
    }

    private static User user(long id, String username, Role role) {
        User user = new User(username, username + "@example.test", "hash", role);
        user.setId(id);
        return user;
    }

    @FunctionalInterface
    private interface ThrowingCall {
        Object run() throws Exception;
    }

    private static final class Fixture {
        final User owner = user(50, "teacher-b", Role.TEACHER);
        final List<User> students = new ArrayList<>();
        final TestClasses classes = new TestClasses();
        final TestMembers members = new TestMembers();
        final TestProgress progress = new TestProgress();
        final ClassService classService;
        final ClassResource classResource = new ClassResource();
        final RankingResource rankingResource = new RankingResource();

        Fixture(User caller) throws Exception {
            Subject subject = new Subject("Math");
            subject.setId(5L);
            SchoolClass schoolClass = new SchoolClass("Owner class", subject, owner, "CODE2345");
            schoolClass.setId(CLASS_ID);
            classes.value = schoolClass;

            for (int i = 0; i < 12; i++) {
                User student = user(i + 1, "student%02d".formatted(i + 1), Role.STUDENT);
                students.add(student);
                members.add(schoolClass, student);
                progress.active.add(new ActiveStudent(student.getId(), student.getUsername()));
                progress.solved.add(new SolvedProblemRow(student.getId(), 1L, 12 - i,
                        LocalDateTime.of(2026, 12, 15, 10, i)));
            }

            CurrentUserService currentUser = new CurrentUserService() {
                @Override
                public User requireUser(HttpServletRequest request) {
                    return caller;
                }
            };
            classService = new ClassService(classes, members, null, null, null, new JoinCodeGenerator());
            RankingService rankingService = new RankingService(progress, classService, members, new TestAssignments());
            inject(classResource, "classService", classService);
            inject(classResource, "currentUserService", currentUser);
            inject(rankingResource, "rankingService", rankingService);
            inject(rankingResource, "currentUserService", currentUser);
        }

        private static void inject(Object target, String fieldName, Object value) throws Exception {
            Field field = target.getClass().getDeclaredField(fieldName);
            field.setAccessible(true);
            field.set(target, value);
        }
    }

    private static final class TestAssignments extends ClassProblemRepository {
        @Override public List<Long> findProblemIdsByClassId(Long classId) { return List.of(1L); }
    }

    private static final class TestClasses extends ClassRepository {
        SchoolClass value;

        @Override
        public Optional<SchoolClass> findByIdWithDetails(Long id) {
            return value != null && value.getId().equals(id) ? Optional.of(value) : Optional.empty();
        }
    }

    private static final class TestMembers extends ClassMemberRepository {
        private final List<ClassMember> values = new ArrayList<>();

        void add(SchoolClass schoolClass, User student) {
            values.add(new ClassMember(schoolClass, student));
        }

        @Override
        public boolean existsByClassIdAndStudentId(Long classId, Long studentId) {
            return values.stream().anyMatch(m -> m.getId().getClassId().equals(classId)
                    && m.getId().getStudentId().equals(studentId));
        }

        @Override
        public List<ClassMember> findByClassIdWithStudent(Long classId) {
            return values.stream().filter(m -> m.getId().getClassId().equals(classId)).toList();
        }

        @Override
        public long countByClassId(Long classId) {
            return values.stream().filter(m -> m.getId().getClassId().equals(classId)).count();
        }
    }

    private static final class TestProgress extends UserProblemProgressRepository {
        final List<ActiveStudent> active = new ArrayList<>();
        final List<SolvedProblemRow> solved = new ArrayList<>();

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
