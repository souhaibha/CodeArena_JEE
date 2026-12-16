package com.codearena.service;

import com.codearena.dto.ClassSubmissionActivityDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.model.Verdict;
import com.codearena.repository.SubmissionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

@ApplicationScoped
public class ClassActivityService {
    private static final int PAGE_SIZE = 20;
    @Inject private ClassService classService;
    @Inject private SubmissionRepository submissionRepository;

    public ClassActivityService() { }
    public ClassActivityService(ClassService classService, SubmissionRepository submissions) {
        this.classService = classService; this.submissionRepository = submissions;
    }

    @Transactional
    public PageResponseDto<ClassSubmissionActivityDto> list(User caller, Long classId, Long problemId,
                                                             Long studentId, String verdictValue, int page) {
        if (caller == null) throw ServiceException.unauthorized("Authentication required");
        if (caller.getRole() != Role.TEACHER && caller.getRole() != Role.ADMIN)
            throw ServiceException.forbidden("Teacher or admin access required");
        classService.requireClassAccess(caller, classId);
        Verdict verdict = parseVerdict(verdictValue);
        int safePage = Math.max(0, page);
        return PageResponseDto.of(submissionRepository.findClassActivity(classId, problemId, studentId, verdict,
                        safePage, PAGE_SIZE), safePage, PAGE_SIZE,
                submissionRepository.countClassActivity(classId, problemId, studentId, verdict));
    }

    private static Verdict parseVerdict(String value) {
        if (value == null || value.isBlank()) return null;
        try { return Verdict.valueOf(value.trim().toUpperCase(java.util.Locale.ROOT)); }
        catch (IllegalArgumentException e) { throw ServiceException.badRequest("Invalid verdict"); }
    }
}
