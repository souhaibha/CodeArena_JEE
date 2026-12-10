package com.codearena.startup;

import com.codearena.model.Language;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import com.codearena.service.SubmissionWorker;
import jakarta.annotation.PostConstruct;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import jakarta.inject.Inject;
import jakarta.security.enterprise.identitystore.Pbkdf2PasswordHash;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Startup initializer (Sections 3.1, 6.4, B5 & B10):
 * 1. Seeds admin, teacher, and student accounts.
 * 2. Seeds Java and Python runner languages.
 * 3. Seeds the initial 12 course-aligned problems.
 * 4. Removes leftover judge containers (codearena-judge-* / sub-*).
 * 5. Resumes any unfinished (PENDING / RUNNING) submissions.
 */
@Singleton
@Startup
public class StartupBean {

    private static final Logger LOG = Logger.getLogger(StartupBean.class.getName());

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private SeedProblems seedProblems;

    @Inject
    private SubmissionWorker submissionWorker;

    @Inject
    private Pbkdf2PasswordHash passwordHasher;

    @PostConstruct
    public void onStartup() {
        try {
            seedUsersAndLanguages();
            removeLeftoverJudgeContainers();
            resumeUnfinishedSubmissions();
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "CodeArena StartupBean encountered an error during initialization", e);
        }
    }

    private void seedUsersAndLanguages() {
        ensureUser("admin", "admin@codearena.edu", "admin123", Role.ADMIN);
        User teacher = ensureUser("teacher", "teacher@codearena.edu", "teacher123", Role.CREATOR);
        ensureUser("student", "student@codearena.edu", "student123", Role.CANDIDATE);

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

        int seeded = seedProblems.seedIfEmpty(teacher);
        if (seeded > 0) {
            LOG.info("CodeArena seeded " + seeded + " initial problems");
        }
    }

    private User ensureUser(String username, String email, String rawPassword, Role role) {
        return submissionRepository.findUserByUsername(username).orElseGet(() -> {
            String hashed = hashPassword(rawPassword);
            User user = new User(username, email, hashed, role);
            return submissionRepository.saveUser(user);
        });
    }

    private String hashPassword(String rawPassword) {
        try {
            return passwordHasher.generate(rawPassword.toCharArray());
        } catch (Exception e) {
            return "{noop}" + rawPassword;
        }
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
