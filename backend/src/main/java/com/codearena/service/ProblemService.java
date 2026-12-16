package com.codearena.service;

import com.codearena.dto.LanguageDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.dto.ProblemDetailDto;
import com.codearena.dto.ProblemClassDto;
import com.codearena.dto.ProblemSummaryDto;
import com.codearena.dto.TagDto;
import com.codearena.model.Difficulty;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.SubmissionRepository.ProblemSubmissionStats;
import com.codearena.repository.TagRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;

@ApplicationScoped
public class ProblemService {

    @Inject
    private ProblemRepository problemRepository;

    @Inject
    private TagRepository tagRepository;

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject private ClassProblemRepository classProblemRepository;
    @Inject private ClassMemberRepository classMemberRepository;

    public ProblemService() {
    }

    public ProblemService(
            ProblemRepository problemRepository,
            TagRepository tagRepository,
            SubmissionRepository submissionRepository
    ) {
        this.problemRepository = problemRepository;
        this.tagRepository = tagRepository;
        this.submissionRepository = submissionRepository;
    }

    public ProblemService(ProblemRepository problemRepository, TagRepository tagRepository,
                          SubmissionRepository submissionRepository, ClassProblemRepository classProblemRepository,
                          ClassMemberRepository classMemberRepository) {
        this(problemRepository, tagRepository, submissionRepository);
        this.classProblemRepository = classProblemRepository;
        this.classMemberRepository = classMemberRepository;
    }

    @Transactional
    public PageResponseDto<ProblemSummaryDto> listPublishedProblems(
            String difficultyStr,
            String tag,
            String query,
            int page,
            int size,
            User currentUser
    ) {
        return listPublishedProblems(difficultyStr, tag, query, page, size, null, currentUser);
    }

    @Transactional
    public PageResponseDto<ProblemSummaryDto> listPublishedProblems(
            String difficultyStr, String tag, String query, int page, int size, Long classId, User currentUser
    ) {
        if (currentUser == null) throw ServiceException.unauthorized("Authentication required");
        if (currentUser.getRole() != Role.STUDENT) throw ServiceException.forbidden("Student problem catalog only");
        if (classId != null && !classMemberRepository.existsByClassIdAndStudentId(classId, currentUser.getId())) {
            throw ServiceException.notFound("Class not found");
        }
        Difficulty difficulty = parseDifficultyOrNull(difficultyStr);
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 10 : Math.min(size, 50);

        List<Problem> problems = problemRepository.searchAssignedToStudent(currentUser.getId(), classId, difficulty, tag, query, safePage, safeSize)
                .stream()
                .filter(problem -> problem.getStatus() == ProblemStatus.PUBLISHED)
                .toList();
        long total = problemRepository.countAssignedToStudent(currentUser.getId(), classId, difficulty, tag, query);
        Set<Long> solvedIds = submissionRepository.findSolvedProblemIdsByUser(currentUser.getId());
        List<Long> problemIds = problems.stream().map(Problem::getId).toList();
        Map<Long, ProblemSubmissionStats> stats = submissionRepository.findProblemSubmissionStats(problemIds);
        Map<Long, List<ProblemClassDto>> visibleClasses = new java.util.HashMap<>();
        for (Object[] row : classProblemRepository.findStudentClassLabels(currentUser.getId(), problemIds)) {
            visibleClasses.computeIfAbsent((Long) row[0], ignored -> new java.util.ArrayList<>())
                    .add(new ProblemClassDto((Long) row[1], (String) row[2]));
        }

        List<ProblemSummaryDto> items = problems.stream()
                .map(p -> {
                    ProblemSubmissionStats problemStats = stats.get(p.getId());
                    long submissions = problemStats != null ? problemStats.submissionCount() : 0L;
                    long accepted = problemStats != null ? problemStats.acceptedCount() : 0L;
                    return ProblemSummaryDto.from(p, solvedIds.contains(p.getId()), submissions, accepted,
                            visibleClasses.getOrDefault(p.getId(), List.of()));
                })
                .toList();

        return PageResponseDto.of(items, safePage, safeSize, total);
    }

    @Transactional
    public ProblemDetailDto getProblemDetail(Long id, User currentUser) {
        if (currentUser == null) throw ServiceException.unauthorized("Authentication required");
        Problem problem = problemRepository.findByIdWithDetails(id)
                .orElseThrow(() -> ServiceException.notFound("Problem not found: " + id));
        boolean author = problem.getAuthor() != null && problem.getAuthor().getId().equals(currentUser.getId());
        if (currentUser.getRole() == Role.STUDENT) {
            if (problem.getStatus() != ProblemStatus.PUBLISHED
                    || !classProblemRepository.isProblemVisibleToStudent(currentUser.getId(), id)) {
                throw ServiceException.notFound("Problem not found: " + id);
            }
        } else if (currentUser.getRole() == Role.TEACHER && !author) {
            throw ServiceException.notFound("Problem not found: " + id);
        }

        boolean solved = currentUser.getRole() == Role.STUDENT
                && submissionRepository.findSolvedProblemIdsByUser(currentUser.getId()).contains(problem.getId());
        return ProblemDetailDto.fromPublic(problem, solved);
    }

    @Transactional
    public List<TagDto> listTags() {
        return tagRepository.findAll().stream()
                .map(TagDto::from)
                .toList();
    }

    @Transactional
    public List<LanguageDto> listEnabledLanguages() {
        return submissionRepository.findEnabledLanguages().stream()
                .map(LanguageDto::from)
                .toList();
    }

    private Difficulty parseDifficultyOrNull(String difficultyStr) {
        if (difficultyStr == null || difficultyStr.isBlank()) {
            return null;
        }
        try {
            return Difficulty.valueOf(difficultyStr.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw ServiceException.badRequest("Invalid difficulty: " + difficultyStr + " (expected EASY, MEDIUM, or HARD)");
        }
    }
}
