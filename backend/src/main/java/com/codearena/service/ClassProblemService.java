package com.codearena.service;

import com.codearena.dto.ClassProblemDto;
import com.codearena.model.ClassProblem;
import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.User;
import com.codearena.repository.ClassProblemRepository;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.SubmissionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Map;

@ApplicationScoped
public class ClassProblemService {
    @Inject private ClassService classService;
    @Inject private ClassProblemRepository assignmentRepository;
    @Inject private ProblemRepository problemRepository;
    @Inject private SubmissionRepository submissionRepository;

    public ClassProblemService() { }
    public ClassProblemService(ClassService classService, ClassProblemRepository assignmentRepository,
                               ProblemRepository problemRepository, SubmissionRepository submissionRepository) {
        this.classService = classService;
        this.assignmentRepository = assignmentRepository;
        this.problemRepository = problemRepository;
        this.submissionRepository = submissionRepository;
    }

    @Transactional
    public List<ClassProblemDto> list(User caller, Long classId) {
        classService.requireClassAccess(caller, classId);
        List<ClassProblem> assignments = assignmentRepository.findByClassId(classId);
        Map<Long, com.codearena.repository.SubmissionRepository.ProblemSubmissionStats> stats = submissionRepository
                .findProblemSubmissionStats(assignments.stream().map(a -> a.getProblem().getId()).toList());
        return assignments.stream().map(a -> {
            var totals = stats.get(a.getProblem().getId());
            return ClassProblemDto.from(a, totals == null ? 0 : totals.submissionCount(), totals == null ? 0 : totals.acceptedCount());
        }).toList();
    }

    @Transactional
    public ClassProblemDto assign(User caller, Long classId, Long problemId) {
        SchoolClass schoolClass = requireManager(caller, classId);
        Problem problem = problemRepository.findByIdWithDetails(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found"));
        requireAssignable(caller, schoolClass, problem);
        if (!assignmentRepository.existsByClassIdAndProblemId(classId, problemId)) {
            assignmentRepository.save(new ClassProblem(schoolClass, problem, caller));
        }
        ClassProblem assignment = assignmentRepository.findByClassId(classId).stream()
                .filter(a -> a.getProblem().getId().equals(problemId)).findFirst()
                .orElseThrow(() -> new IllegalStateException("Assigned problem could not be reloaded"));
        var totals = submissionRepository.findProblemSubmissionStats(List.of(problemId)).get(problemId);
        return ClassProblemDto.from(assignment, totals == null ? 0 : totals.submissionCount(), totals == null ? 0 : totals.acceptedCount());
    }

    @Transactional
    public void unassign(User caller, Long classId, Long problemId) {
        SchoolClass schoolClass = requireManager(caller, classId);
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> ServiceException.notFound("Problem not found"));
        if (caller.getRole() == Role.TEACHER && !problem.getAuthor().getId().equals(caller.getId())) {
            throw ServiceException.forbidden("Teachers may only manage their own problems");
        }
        assignmentRepository.deleteByClassIdAndProblemId(schoolClass.getId(), problem.getId());
    }

    private SchoolClass requireManager(User caller, Long classId) {
        SchoolClass schoolClass = classService.requireClassAccess(caller, classId);
        if (caller.getRole() != Role.TEACHER && caller.getRole() != Role.ADMIN) {
            throw ServiceException.forbidden("Teacher or admin access required");
        }
        if (schoolClass.isArchived()) throw ServiceException.conflict("Archived classes are read-only");
        return schoolClass;
    }

    private static void requireAssignable(User caller, SchoolClass schoolClass, Problem problem) {
        if (problem.getStatus() != ProblemStatus.PUBLISHED) {
            throw ServiceException.badRequest("Only published problems can be assigned");
        }
        if (caller.getRole() == Role.TEACHER) {
            if (!problem.getAuthor().getId().equals(caller.getId())) {
                throw ServiceException.forbidden("Teachers may only assign their own problems");
            }
            if (!schoolClass.getTeacher().getId().equals(caller.getId())) {
                throw ServiceException.forbidden("Teachers may only assign problems to their own classes");
            }
        }
    }
}
