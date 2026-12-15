package com.codearena;

import com.codearena.auth.filter.DenyByDefaultFeature;
import com.codearena.dto.RankingEntryDto;
import com.codearena.dto.RankingResponseDto;
import com.codearena.judge.JudgeResult;
import com.codearena.judge.Verdict;
import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProgressStatus;
import com.codearena.model.Role;
import com.codearena.model.Submission;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.model.UserProblemProgress;
import com.codearena.model.UserProblemProgressId;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.TestCaseRepository;
import com.codearena.repository.TestResultRepository;
import com.codearena.repository.UserProblemProgressRepository;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.UserProblemProgressRepository.ActiveStudent;
import com.codearena.repository.UserProblemProgressRepository.SolvedProblemRow;
import com.codearena.rest.RankingResource;
import com.codearena.service.RankingService;
import com.codearena.service.ClassService;
import com.codearena.service.ServiceException;
import com.codearena.service.SubmissionTxHelper;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RankingServiceTest {

    @Test
    void recordFirstSolveIsIdempotentAcrossRepeatedAcSubmissions() {
        InMemoryProgressRepository repo = new InMemoryProgressRepository();
        RankingService service = new RankingService(repo);

        User student = student(1L, "alice");
        Problem problem = problem(10L, Difficulty.MEDIUM);
        LocalDateTime firstTime = LocalDateTime.of(2026, 12, 12, 10, 0, 0);
        LocalDateTime secondTime = LocalDateTime.of(2026, 12, 12, 11, 0, 0);

        service.recordFirstSolve(student, problem, firstTime);
        assertEquals(1, repo.saveCalls);

        UserProblemProgress stored = repo.findByUserIdAndProblemId(1L, 10L).orElseThrow();
        assertEquals(ProgressStatus.SOLVED, stored.getStatus());
        assertEquals(firstTime, stored.getSolvedAt());

        // Second AC must not save again or overwrite solvedAt
        service.recordFirstSolve(student, problem, secondTime);
        assertEquals(1, repo.saveCalls);
        assertEquals(firstTime, repo.findByUserIdAndProblemId(1L, 10L).orElseThrow().getSolvedAt());
    }

    @Test
    void rankingOrdersByPointsDescThenEarliestLastSolveAndCapsTopTen() {
        InMemoryProgressRepository repo = new InMemoryProgressRepository();
        LocalDateTime base = LocalDateTime.of(2026, 12, 12, 9, 0, 0);

        // Two students tied at 4 points: "bob" finished earlier than "alice" -> bob must rank #1
        repo.activeStudents.add(new ActiveStudent(1L, "alice"));
        repo.solvedRows.add(new SolvedProblemRow(1L, 1, base.plusMinutes(5)));
        repo.solvedRows.add(new SolvedProblemRow(1L, 3, base.plusMinutes(30)));

        repo.activeStudents.add(new ActiveStudent(2L, "bob"));
        repo.solvedRows.add(new SolvedProblemRow(2L, 2, base.plusMinutes(10)));
        repo.solvedRows.add(new SolvedProblemRow(2L, 2, base.plusMinutes(20)));

        // Add 10 more students with 1 point each at staggered times
        for (long i = 3; i <= 12; i++) {
            repo.activeStudents.add(new ActiveStudent(i, "student" + i));
            repo.solvedRows.add(new SolvedProblemRow(i, 1, base.plusMinutes(i)));
        }

        // Add 1 active student with 0 solves
        repo.activeStudents.add(new ActiveStudent(13L, "zero"));

        RankingService service = new RankingService(repo);
        User eleventhCaller = student(11L, "student11");
        RankingResponseDto response = service.getRanking(eleventhCaller);

        assertEquals(10, response.entries().size());
        assertEquals(13, response.totalUsers());

        RankingEntryDto first = response.entries().get(0);
        assertEquals(1, first.rank());
        assertEquals("bob", first.username());
        assertEquals(4, first.points());
        assertEquals(2, first.solvedCount());
        assertEquals(base.plusMinutes(20), first.lastAcceptedAt());

        RankingEntryDto second = response.entries().get(1);
        assertEquals(2, second.rank());
        assertEquals("alice", second.username());
        assertEquals(4, second.points());
        assertEquals(2, second.solvedCount());
        assertEquals(base.plusMinutes(30), second.lastAcceptedAt());

        assertEquals(11, response.myRank());
        assertEquals(1, response.myPoints());
        assertEquals(1, response.mySolvedCount());
    }

    @Test
    void studentsWithEqualPointsAndLastSolveTimeShareCompetitionRank() {
        InMemoryProgressRepository repo = new InMemoryProgressRepository();
        LocalDateTime base = LocalDateTime.of(2026, 12, 12, 9, 0, 0);

        addSolvedStudent(repo, 1L, "first", 5, base);
        addSolvedStudent(repo, 2L, "second", 4, base.plusMinutes(1));
        addSolvedStudent(repo, 3L, "third", 3, base.plusMinutes(2));
        addSolvedStudent(repo, 4L, "tied", 3, base.plusMinutes(2));
        addSolvedStudent(repo, 5L, "fifth", 2, base.plusMinutes(3));

        RankingResponseDto response = new RankingService(repo).getRanking(student(4L, "tied"));

        assertEquals(List.of(1, 2, 3, 3, 5),
                response.entries().stream().map(RankingEntryDto::rank).toList());
        assertEquals(3, response.myRank());
    }

    @Test
    void nonStudentCallerSeesLeaderboardWithoutPersonalRank() {
        InMemoryProgressRepository repo = new InMemoryProgressRepository();
        repo.activeStudents.add(new ActiveStudent(1L, "alice"));
        repo.solvedRows.add(new SolvedProblemRow(1L, 3, LocalDateTime.of(2026, 12, 12, 12, 0)));

        RankingService service = new RankingService(repo);
        User teacher = new User("prof", "prof@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(99L);

        RankingResponseDto response = service.getRanking(teacher);
        assertNull(response.myRank());
        assertEquals(0, response.myPoints());
        assertEquals(0, response.mySolvedCount());
        assertEquals(1, response.totalUsers());
        assertEquals(1, response.entries().size());
    }

    @Test
    void submissionTxHelperRecordsSolveOnlyOnAc() {
        User student = student(1L, "alice");
        Problem problem = problem(10L, Difficulty.EASY);

        Submission sub = new Submission();
        sub.setId(100L);
        sub.setUser(student);
        sub.setProblem(problem);

        InMemoryProgressRepository progressRepo = new InMemoryProgressRepository();
        RankingService rankingService = new RankingService(progressRepo);

        SubmissionRepository subRepo = new SubmissionRepository() {
            @Override
            public Optional<Submission> findById(Long id) {
                return id != null && id.equals(100L) ? Optional.of(sub) : Optional.empty();
            }

            @Override
            public Submission save(Submission submission) {
                return submission;
            }
        };
        TestCaseRepository tcRepo = new TestCaseRepository() {
            @Override
            public List<TestCase> findByProblemId(Long problemId) {
                return List.of();
            }
        };
        TestResultRepository trRepo = new TestResultRepository();

        SubmissionTxHelper txHelper = new SubmissionTxHelper(subRepo, tcRepo, trRepo, rankingService);

        txHelper.completeSuccess(100L, new JudgeResult(Verdict.WA, 0, 1, 10, null, List.of()));
        assertEquals(0, progressRepo.saveCalls);

        txHelper.completeSuccess(100L, new JudgeResult(Verdict.AC, 1, 1, 10, null, List.of()));
        assertEquals(1, progressRepo.saveCalls);
        assertTrue(progressRepo.findByUserIdAndProblemId(1L, 10L).isPresent());
    }

    @Test
    void rankingResourceHasSecurityAnnotation() throws NoSuchMethodException {
        Method m = RankingResource.class.getDeclaredMethod("getRanking", Long.class, Integer.class, String.class, HttpServletRequest.class);
        assertTrue(DenyByDefaultFeature.hasSecurityAnnotation(RankingResource.class, m));
    }

    @Test
    void teacherMustProvideClassIdForRanking() {
        User teacher = new User("prof", "prof@example.test", "hash", Role.TEACHER);
        ServiceException ex = assertThrows(ServiceException.class,
                () -> new RankingService(new InMemoryProgressRepository()).getRanking(teacher, null));
        assertEquals(400, ex.getStatus().getStatusCode());
    }

    @Test
    void rankingRejectsTeacherWhoDoesNotOwnClass() {
        ClassService access = mock(ClassService.class);
        doThrow(ServiceException.forbidden("forbidden")).when(access).requireClassAccess(any(User.class), eq(42L));
        RankingService service = new RankingService(new InMemoryProgressRepository(), access,
                mock(ClassMemberRepository.class));
        User teacher = new User("prof", "prof@example.test", "hash", Role.TEACHER);
        ServiceException ex = assertThrows(ServiceException.class, () -> service.getRanking(teacher, 42L));
        assertEquals(403, ex.getStatus().getStatusCode());
    }

    private static User student(Long id, String username) {
        User user = new User(username, username + "@codearena.edu", "hash", Role.STUDENT);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static Problem problem(Long id, Difficulty difficulty) {
        Problem p = new Problem();
        p.setId(id);
        p.setDifficulty(difficulty);
        p.setPoints(difficulty.getDefaultPoints());
        return p;
    }

    private static void addSolvedStudent(
            InMemoryProgressRepository repo,
            Long userId,
            String username,
            int points,
            LocalDateTime solvedAt
    ) {
        repo.activeStudents.add(new ActiveStudent(userId, username));
        repo.solvedRows.add(new SolvedProblemRow(userId, points, solvedAt));
    }

    private static final class InMemoryProgressRepository extends UserProblemProgressRepository {
        final Map<UserProblemProgressId, UserProblemProgress> store = new HashMap<>();
        final List<ActiveStudent> activeStudents = new ArrayList<>();
        final List<SolvedProblemRow> solvedRows = new ArrayList<>();
        int saveCalls = 0;

        @Override
        public Optional<UserProblemProgress> findByUserIdAndProblemId(Long userId, Long problemId) {
            return Optional.ofNullable(store.get(new UserProblemProgressId(userId, problemId)));
        }

        @Override
        public UserProblemProgress save(UserProblemProgress progress) {
            saveCalls++;
            if (progress.getId() == null) {
                progress.setId(new UserProblemProgressId(progress.getUser().getId(), progress.getProblem().getId()));
            }
            store.put(progress.getId(), progress);
            return progress;
        }

        @Override
        public List<ActiveStudent> findActiveStudents() {
            return activeStudents;
        }

        @Override
        public List<SolvedProblemRow> findSolvedRowsForActiveStudents() {
            return solvedRows;
        }
    }
}
