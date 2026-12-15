package com.codearena.service;

import com.codearena.dto.SubjectDto;
import com.codearena.model.Role;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.repository.SubjectRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;

@ApplicationScoped
public class SubjectService {

    @Inject
    private SubjectRepository subjectRepository;

    public SubjectService() {
    }

    public SubjectService(SubjectRepository subjectRepository) {
        this.subjectRepository = subjectRepository;
    }

    public List<SubjectDto> list(User caller) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        return subjectRepository.findAllOrderByName().stream()
                .map(s -> new SubjectDto(s.getId(), s.getName()))
                .toList();
    }

    @Transactional
    public SubjectDto create(User caller, String rawName) {
        requireAdmin(caller);
        String name = validateName(rawName);
        if (subjectRepository.findByNameIgnoreCase(name).isPresent()) {
            throw ServiceException.conflict("Subject already exists");
        }
        Subject saved = subjectRepository.save(new Subject(name));
        return new SubjectDto(saved.getId(), saved.getName());
    }

    @Transactional
    public SubjectDto rename(User caller, Long id, String rawName) {
        requireAdmin(caller);
        String name = validateName(rawName);
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> ServiceException.notFound("Subject not found"));
        subjectRepository.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(subject.getId())) {
                throw ServiceException.conflict("Subject already exists");
            }
        });
        subject.setName(name);
        Subject saved = subjectRepository.save(subject);
        return new SubjectDto(saved.getId(), saved.getName());
    }

    private static void requireAdmin(User caller) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.ADMIN) {
            throw ServiceException.forbidden("Admin role required");
        }
    }

    private static String validateName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw ServiceException.badRequest("Subject name is required");
        }
        String trimmed = rawName.trim();
        if (trimmed.length() > 100) {
            throw ServiceException.badRequest("Subject name must be at most 100 characters");
        }
        return trimmed;
    }
}
