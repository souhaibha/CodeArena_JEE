package com.codearena.service;

import com.codearena.dto.AdminStudentDto;
import com.codearena.dto.ClassLabelDto;
import com.codearena.dto.PageResponseDto;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.SubmissionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@ApplicationScoped
public class AdminStudentSearchService {
    private static final int PAGE_SIZE = 20;
    @Inject private SubmissionRepository submissionRepository;
    @Inject private ClassMemberRepository classMemberRepository;

    public AdminStudentSearchService() { }
    public AdminStudentSearchService(SubmissionRepository users, ClassMemberRepository members) {
        this.submissionRepository = users; this.classMemberRepository = members;
    }

    @Transactional
    public PageResponseDto<AdminStudentDto> search(User caller, String query, Long classId, int page) {
        if (caller == null) throw ServiceException.unauthorized("Authentication required");
        if (caller.getRole() != Role.ADMIN) throw ServiceException.forbidden("Admin role required");
        int safePage = Math.max(0, page);
        var users = submissionRepository.searchStudents(query, classId, safePage, PAGE_SIZE);
        List<Long> ids = users.stream().map(com.codearena.model.User::getId).toList();
        Map<Long, List<ClassLabelDto>> labels = new HashMap<>();
        for (Object[] row : classMemberRepository.findClassLabelsForStudents(ids)) {
            labels.computeIfAbsent((Long) row[0], ignored -> new ArrayList<>())
                    .add(new ClassLabelDto((Long) row[1], (String) row[2]));
        }
        List<AdminStudentDto> items = users.stream().map(u -> new AdminStudentDto(u.getId(), u.getUsername(), u.getEmail(),
                List.copyOf(labels.getOrDefault(u.getId(), List.of())))).toList();
        return PageResponseDto.of(items, safePage, PAGE_SIZE, submissionRepository.countStudents(query, classId));
    }
}
