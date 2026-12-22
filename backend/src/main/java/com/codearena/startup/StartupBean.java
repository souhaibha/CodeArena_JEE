package com.codearena.startup;

import com.codearena.auth.security.PasswordHasher;
import com.codearena.model.Language;
import com.codearena.model.ClassMember;
import com.codearena.model.ClassProblem;
import com.codearena.model.Problem;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.model.ProgressStatus;
import com.codearena.model.UserProblemProgress;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ClassRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubjectRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.UserProblemProgressRepository;
import com.codearena.service.JoinCodeGenerator;
import com.codearena.service.SubmissionWorker;
import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.inject.Inject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Startup initializer:
 * 1. Optionally seeds admin, teacher, and student demo accounts.
 * 2. Seeds Java and Python runner languages.
 * 3. Optionally seeds the initial 12 course-aligned problems.
 * 4. Removes leftover judge containers (codearena-judge-* / sub-*).
 * 5. Resumes any unfinished (PENDING / RUNNING) submissions.
 */
@Singleton
@Startup
public class StartupBean {

    static final String DEMO_ADMIN_EMAIL = "ENSIASD@admin.com";
    static final String DEMO_TEACHER_EMAIL = "ENSIASD@TEACHER.com";
    static final String DEMO_STUDENT_EMAIL = "ENSIASD@STUDENT.com";
    static final String DEMO_PASSWORD = "ENSIASD2026";

    private static final Logger LOG = Logger.getLogger(StartupBean.class.getName());

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private SeedProblems seedProblems;

    @Inject
    private SubmissionWorker submissionWorker;

    @Inject
    private PasswordHasher passwordHasher;

    @Inject
    private SubjectRepository subjectRepository;

    @Inject
    private ClassRepository classRepository;

    @Inject
    private ClassMemberRepository classMemberRepository;

    @Inject
    private ClassProblemRepository classProblemRepository;

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private UserProblemProgressRepository progressRepository;

    @Inject
    private JoinCodeGenerator joinCodeGenerator;

    @PostConstruct
    public void onStartup() {
        try {
            seedLanguages();
            if (isDemoSeedingEnabled(System.getenv("CODEARENA_SEED_DEMO"))) {
                seedDemoUsersAndProblems();
                seedDemoClasses();
            }
            removeLeftoverJudgeContainers();
            resumeUnfinishedSubmissions();
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "CodeArena StartupBean encountered an error during initialization", e);
            throw new IllegalStateException("CodeArena startup initialization failed", e);
        }
    }

    static boolean isDemoSeedingEnabled(String configuredValue) {
        return Boolean.parseBoolean(configuredValue);
    }

    private void seedDemoUsersAndProblems() {
        ensureDemoAccount("admin", DEMO_ADMIN_EMAIL, "admin@codearena.edu", DEMO_PASSWORD, Role.ADMIN);
        User teacher = ensureDemoTeacher("teacher", DEMO_TEACHER_EMAIL, DEMO_PASSWORD);
        ensureDemoAccount("student", DEMO_STUDENT_EMAIL, "student@codearena.edu", DEMO_PASSWORD, Role.STUDENT);

        int seeded = seedProblems.seedIfEmpty(teacher);
        if (seeded > 0) {
            LOG.info("CodeArena seeded " + seeded + " initial problems");
        }
    }

    private void seedDemoClasses() {
        User teacherA = ensureDemoTeacher("teacher", DEMO_TEACHER_EMAIL, DEMO_PASSWORD);
        User teacherB = ensureDemoTeacher("teacher2", "teacher2@codearena.edu", DEMO_PASSWORD);
        List<User> students = new ArrayList<>();
        students.add(submissionRepository.findUserByUsername("student").orElseThrow());
        for (int i = 2; i <= 12; i++) {
            students.add(ensureUser("student" + i, "student" + i + "@codearena.edu", DEMO_PASSWORD, Role.STUDENT));
        }

        Subject math = ensureSubject("Mathematics");
        Subject algorithms = ensureSubject("Algorithms");
        Subject programming = ensureSubject("Programming");
        SchoolClass classA = ensureClass("Algorithms A", algorithms, teacherA);
        SchoolClass classB = ensureClass("Programming A", programming, teacherB);
        SchoolClass classC = ensureClass("Mathematics A", math, teacherA);

        seedClassProblems(classA, classB, classC, teacherA, teacherB,
                problemRepository.findByStatus(com.codearena.model.ProblemStatus.PUBLISHED));

        for (int i = 0; i < 4; i++) addDemoMember(classA, students.get(i));
        for (int i = 4; i < 8; i++) addDemoMember(classB, students.get(i));
        addDemoMember(classB, students.get(0));
        for (int i = 8; i < 12; i++) addDemoMember(classC, students.get(i));

        List<Problem> problems = problemRepository.findByStatus(com.codearena.model.ProblemStatus.PUBLISHED);
        for (int i = 0; i < students.size() && !problems.isEmpty(); i++) {
            Problem problem = problems.get(i % problems.size());
            User student = students.get(i);
            if (progressRepository.findByUserIdAndProblemId(student.getId(), problem.getId()).isEmpty()) {
                progressRepository.save(new UserProblemProgress(student, problem, ProgressStatus.SOLVED,
                        java.time.LocalDateTime.now().minusMinutes(i + 1L)));
            }
        }
    }

    private void seedClassProblems(SchoolClass classA, SchoolClass classB, SchoolClass classC,
                                   User teacherA, User teacherB, List<Problem> problems) {
        for (int i = 0; i < problems.size(); i++) {
            Problem problem = problems.get(i);
            // Deliberately overlap most seed problems while keeping the first one class-specific.
            if (i < 6 || i >= 9) ensureClassProblem(classA, problem, teacherA);
            if (i >= 1 && i < 9) ensureClassProblem(classB, problem, teacherB);
            if (i >= 4 && i < 10) ensureClassProblem(classC, problem, teacherA);
        }
    }

    private void ensureClassProblem(SchoolClass schoolClass, Problem problem, User assignedBy) {
        if (!classProblemRepository.existsByClassIdAndProblemId(schoolClass.getId(), problem.getId())) {
            classProblemRepository.save(new ClassProblem(schoolClass, problem, assignedBy));
        }
    }

    private Subject ensureSubject(String name) {
        return subjectRepository.findByNameIgnoreCase(name).orElseGet(() -> subjectRepository.save(new Subject(name)));
    }

    private SchoolClass ensureClass(String name, Subject subject, User teacher) {
        return classRepository.findByTeacherId(teacher.getId()).stream()
                .filter(c -> c.getName().equalsIgnoreCase(name)).findFirst()
                .orElseGet(() -> classRepository.save(new SchoolClass(name, subject, teacher,
                        joinCodeGenerator.generateUnique(classRepository::existsByJoinCode))));
    }

    private void addDemoMember(SchoolClass schoolClass, User student) {
        if (!classMemberRepository.existsByClassIdAndStudentId(schoolClass.getId(), student.getId())) {
            classMemberRepository.save(new ClassMember(schoolClass, student));
        }
    }

    private void seedLanguages() {
        ensureLanguage(
                "java",
                "Java 21",
                "codearena-runner-java:local",
                "Main.java",
                "javac Main.java",
                "java -Xmx192m Main",
                true
        );
        ensureLanguage(
                "python",
                "Python 3",
                "codearena-runner-python:local",
                "solution.py",
                null,
                "python3 solution.py",
                true
        );
    }

    private User ensureUser(String username, String email, String rawPassword, Role role) {
        return submissionRepository.findUserByUsername(username).orElseGet(() -> {
            String hashed = hashPassword(rawPassword);
            User user = new User(username, email, hashed, role);
            return submissionRepository.saveUser(user);
        });
    }

    User ensureDemoAccount(String username, String email, String legacyEmail, String rawPassword, Role role) {
        Optional<User> existing = submissionRepository.findUserByUsername(username);
        if (existing.isEmpty()) {
            return ensureUser(username, email, rawPassword, role);
        }
        User user = existing.get();
        boolean legacyMatch = legacyEmail != null && legacyEmail.equalsIgnoreCase(user.getEmail());
        boolean exactMatch = email.equalsIgnoreCase(user.getEmail());
        if (!legacyMatch && !exactMatch) {
            return user;
        }
        boolean changed = false;
        if (!email.equals(user.getEmail())) {
            user.setEmail(email);
            changed = true;
        }
        if (legacyMatch && passwordHasher != null) {
            user.setPasswordHash(hashPassword(rawPassword));
            changed = true;
        }
        if (user.getRole() != role) {
            user.setRole(role);
            changed = true;
        }
        if (!user.isActive()) {
            user.setActive(true);
            changed = true;
        }
        return changed ? submissionRepository.saveUser(user) : user;
    }

    User ensureDemoTeacher(String username, String email, String rawPassword) {
        Optional<User> existing = submissionRepository.findUserByUsername(username);
        if (existing.isEmpty()) {
            return ensureUser(username, email, rawPassword, Role.TEACHER);
        }
        User user = existing.get();
        String legacyEmail = username + "@codearena.edu";
        boolean exactMatch = email.equalsIgnoreCase(user.getEmail());
        boolean legacyMatch = legacyEmail.equalsIgnoreCase(user.getEmail());
        if (user.getRole() != Role.TEACHER && !exactMatch && !legacyMatch) {
            throw new IllegalStateException("Reserved demo teacher username has a different email: " + username);
        }
        boolean changed = false;
        if ((exactMatch || legacyMatch) && !email.equals(user.getEmail())) {
            user.setEmail(email);
            changed = true;
        }
        if (legacyMatch && !email.equalsIgnoreCase(legacyEmail) && passwordHasher != null) {
            user.setPasswordHash(hashPassword(rawPassword));
            changed = true;
        }
        if (user.getRole() != Role.TEACHER) {
            user.setRole(Role.TEACHER);
            changed = true;
        }
        return changed ? submissionRepository.saveUser(user) : user;
    }

    private String hashPassword(String rawPassword) {
        return passwordHasher.hash(rawPassword.toCharArray());
    }

    private void ensureLanguage(
            String code,
            String name,
            String image,
            String fileName,
            String compileCmd,
            String runCmd,
            boolean enabled
    ) {
        if (submissionRepository.findLanguageByCode(code).isEmpty()) {
            Language language = new Language(code, name, image, fileName, compileCmd, runCmd, enabled);
            submissionRepository.saveLanguage(language);
        }
    }

    private void removeLeftoverJudgeContainers() {
        for (String prefix : List.of("codearena-judge-", "sub-")) {
            try {
                Process listProc = new ProcessBuilder("docker", "ps", "-aq", "--filter", "name=" + prefix)
                        .redirectError(ProcessBuilder.Redirect.DISCARD)
                        .start();
                List<String> containerIds = new ArrayList<>();
                try (BufferedReader reader = new BufferedReader(
                        new InputStreamReader(listProc.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        String id = line.trim();
                        if (!id.isEmpty()) {
                            containerIds.add(id);
                        }
                    }
                }
                if (listProc.waitFor(5, TimeUnit.SECONDS) && !containerIds.isEmpty()) {
                    List<String> rmCmd = new ArrayList<>();
                    rmCmd.add("docker");
                    rmCmd.add("rm");
                    rmCmd.add("-f");
                    rmCmd.addAll(containerIds);
                    Process rmProc = new ProcessBuilder(rmCmd)
                            .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                            .redirectError(ProcessBuilder.Redirect.DISCARD)
                            .start();
                    rmProc.waitFor(10, TimeUnit.SECONDS);
                    LOG.info("Removed " + containerIds.size() + " leftover judge containers (" + prefix + "*)");
                }
            } catch (Exception ignored) {
                // Docker daemon may not be reachable at startup; do not fail deployment
            }
        }
    }

    private void resumeUnfinishedSubmissions() {
        List<Long> unfinishedIds = submissionRepository.findUnfinishedIds();
        if (!unfinishedIds.isEmpty()) {
            LOG.info("Resuming " + unfinishedIds.size() + " unfinished submissions at startup");
            for (Long id : unfinishedIds) {
                submissionWorker.enqueue(id);
            }
        }
    }
}
