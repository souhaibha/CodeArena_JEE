package com.codearena.service;

import com.codearena.dto.PageResponseDto;
import com.codearena.dto.SubmissionHistoryItemDto;
import com.codearena.model.Submission;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;

@ApplicationScoped
public class HistoryService {

    @Inject
    private SubmissionRepository submissionRepository;

    @Transactional
    public PageResponseDto<SubmissionHistoryItemDto> getUserHistory(User currentUser, Long problemId, int page, int size) {
        if (currentUser == null || currentUser.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students may view submission history");
        }
        int safePage = Math.max(0, page);
        int safeSize = size <= 0 ? 15 : Math.min(size, 50);

        List<Submission> submissions = submissionRepository.findByUser(currentUser.getId(), problemId, safePage, safeSize);
        long total = submissionRepository.countByUser(currentUser.getId(), problemId);

        List<SubmissionHistoryItemDto> items = submissions.stream()
                .map(SubmissionHistoryItemDto::from)
                .toList();

        return PageResponseDto.of(items, safePage, safeSize, total);
    }
}
