package com.codearena.service;

import com.codearena.dto.ClassCreateRequest;
import com.codearena.dto.ClassDto;
import com.codearena.dto.ClassMemberDto;
import com.codearena.dto.MemberAddResultDto;
import com.codearena.dto.ClassUpdateRequest;
import com.codearena.model.ClassMember;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassRepository;
import com.codearena.repository.SubjectRepository;
import com.codearena.repository.SubmissionRepository;
import com.codearena.repository.UserProblemProgressRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;

import java.util.List;
import java.util.Map;

@ApplicationScoped
public class ClassService {

    @Inject
    private ClassRepository classRepository;

    @Inject
    private ClassMemberRepository memberRepository;

    @Inject
    private SubjectRepository subjectRepository;

    @Inject
    private SubmissionRepository submissionRepository;

    @Inject
    private UserProblemProgressRepository progressRepository;

    @Inject
    private JoinCodeGenerator joinCodeGenerator;

    public ClassService() {
    }

    public ClassService(
            ClassRepository classRepository,
            ClassMemberRepository memberRepository,
            SubjectRepository subjectRepository,
            SubmissionRepository submissionRepository,
            UserProblemProgressRepository progressRepository,
            JoinCodeGenerator joinCodeGenerator
    ) {
        this.classRepository = classRepository;
        this.memberRepository = memberRepository;
        this.subjectRepository = subjectRepository;
        this.submissionRepository = submissionRepository;
        this.progressRepository = progressRepository;
        this.joinCodeGenerator = joinCodeGenerator;
    }

    /**
     * Central ownership & membership check:
     * allows ADMIN, the owning TEACHER, or (read-only) a member STUDENT; otherwise throws 403.
     */
    public SchoolClass requireClassAccess(User user, Long classId) {
        if (user == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        SchoolClass schoolClass = classRepository.findByIdWithDetails(classId)
                .orElseThrow(() -> ServiceException.notFound("Class not found"));

        if (user.getRole() == Role.ADMIN) {
            return schoolClass;
        }
        if (user.getRole() == Role.TEACHER && schoolClass.getTeacher().getId().equals(user.getId())) {
            return schoolClass;
        }
        if (user.getRole() == Role.STUDENT && memberRepository.existsByClassIdAndStudentId(classId, user.getId())) {
            return schoolClass;
        }
        throw ServiceException.forbidden("You do not have access to this class");
    }

    private SchoolClass requireManageAccess(User user, Long classId) {
        SchoolClass schoolClass = requireClassAccess(user, classId);
        if (user.getRole() == Role.ADMIN) {
            return schoolClass;
        }
        if (user.getRole() == Role.TEACHER && schoolClass.getTeacher().getId().equals(user.getId())) {
            return schoolClass;
        }
        throw ServiceException.forbidden("Teacher or admin access required");
    }

    @Transactional
    public ClassDto create(User caller, ClassCreateRequest req) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.TEACHER && caller.getRole() != Role.ADMIN) {
            throw ServiceException.forbidden("Only teachers and admins can create classes");
        }
        if (req == null || req.subjectId() == null) {
            throw ServiceException.badRequest("Subject is required");
        }
        String name = validateClassName(req.name());

        Subject subject = subjectRepository.findById(req.subjectId())
                .orElseThrow(() -> ServiceException.notFound("Subject not found"));

        User teacher = caller;
        if (caller.getRole() == Role.ADMIN && req.teacherId() != null) {
            teacher = submissionRepository.findUserById(req.teacherId())
                    .orElseThrow(() -> ServiceException.notFound("Teacher not found"));
            if (teacher.getRole() != Role.TEACHER && teacher.getRole() != Role.ADMIN) {
                throw ServiceException.badRequest("Assigned user must be a teacher");
            }
        }

        if (classRepository.existsByTeacherIdAndNameIgnoreCase(teacher.getId(), name, null)) {
            throw ServiceException.conflict("You already have a class with this name");
        }

        String joinCode = joinCodeGenerator.generateUnique(classRepository::existsByJoinCode);
        SchoolClass created = classRepository.save(new SchoolClass(name, subject, teacher, joinCode));
        return toDto(created, 0L, true);
    }

    public List<ClassDto> listClasses(User caller) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        List<SchoolClass> classes;
        if (caller.getRole() == Role.ADMIN) {
            classes = classRepository.findAllWithDetails();
        } else if (caller.getRole() == Role.TEACHER) {
            classes = classRepository.findByTeacherId(caller.getId());
        } else {
            throw ServiceException.forbidden("Access denied");
        }
        return toDtoList(classes, true);
    }

    public ClassDto getClass(User caller, Long classId) {
        SchoolClass schoolClass = requireClassAccess(caller, classId);
        long count = memberRepository.countByClassId(classId);
        boolean includeCode = caller.getRole() == Role.ADMIN || caller.getRole() == Role.TEACHER;
        return toDto(schoolClass, count, includeCode);
    }

    @Transactional
    public ClassDto updateClass(User caller, Long classId, ClassUpdateRequest req) {
        SchoolClass schoolClass = requireManageAccess(caller, classId);
        if (req == null) {
            throw ServiceException.badRequest("Update payload is required");
        }
        if (schoolClass.isArchived()) {
            throw ServiceException.badRequest("Archived class is read-only");
        }

        if (req.name() != null) {
            String nextName = validateClassName(req.name());
            if (classRepository.existsByTeacherIdAndNameIgnoreCase(
                    schoolClass.getTeacher().getId(), nextName, schoolClass.getId())) {
                throw ServiceException.conflict("Teacher already has a class with this name");
            }
            schoolClass.setName(nextName);
        }

        if (Boolean.TRUE.equals(req.regenerateCode())) {
            schoolClass.setJoinCode(joinCodeGenerator.generateUnique(classRepository::existsByJoinCode));
        }

        if (Boolean.TRUE.equals(req.archived())) {
            schoolClass.setArchived(true);
        }

        SchoolClass saved = classRepository.save(schoolClass);
        long count = memberRepository.countByClassId(saved.getId());
        return toDto(saved, count, true);
    }

    @Transactional
    public ClassDto archive(User caller, Long classId) {
        return updateClass(caller, classId, new ClassUpdateRequest(null, true, null));
    }

    @Transactional
    public ClassDto regenerateCode(User caller, Long classId) {
        return updateClass(caller, classId, new ClassUpdateRequest(null, null, true));
    }

    public List<ClassMemberDto> listMembers(User caller, Long classId) {
        requireManageAccess(caller, classId);
        List<ClassMember> members = memberRepository.findByClassIdWithStudent(classId);
        List<Long> studentIds = members.stream().map(m -> m.getStudent().getId()).toList();
        Map<Long, Integer> solvedCounts = progressRepository.countSolvedByUserIds(studentIds);
        Map<Long, java.time.LocalDateTime> latestSubmissions = submissionRepository.findLatestClassSubmissionAt(classId);

        return members.stream()
                .map(m -> new ClassMemberDto(
                        m.getStudent().getId(),
                        m.getStudent().getUsername(),
                        m.getStudent().getEmail(),
                        solvedCounts.getOrDefault(m.getStudent().getId(), 0),
                        m.getJoinedAt(),
                        latestSubmissions.get(m.getStudent().getId())
                ))
                .toList();
    }

    @Transactional
    public void removeMember(User caller, Long classId, Long studentId) {
        SchoolClass schoolClass = requireManageAccess(caller, classId);
        if (schoolClass.isArchived()) {
            throw ServiceException.badRequest("Archived class is read-only");
        }
        boolean removed = memberRepository.deleteByClassIdAndStudentId(classId, studentId);
        if (!removed) {
            throw ServiceException.notFound("Student is not a member of this class");
        }
    }

    @Transactional
    public void addMember(User caller, Long classId, Long studentId) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.ADMIN) {
            throw ServiceException.forbidden("Only admins can add members directly");
        }
        SchoolClass schoolClass = classRepository.findByIdWithDetails(classId)
                .orElseThrow(() -> ServiceException.notFound("Class not found"));
        if (schoolClass.isArchived()) {
            throw ServiceException.badRequest("Archived class is read-only");
        }
        User student = submissionRepository.findUserById(studentId)
                .orElseThrow(() -> ServiceException.notFound("Student not found"));
        if (student.getRole() != Role.STUDENT || !student.isActive()) {
            throw ServiceException.badRequest("Only active students can be added to a class");
        }
        if (!memberRepository.existsByClassIdAndStudentId(classId, studentId)) {
            memberRepository.save(new ClassMember(schoolClass, student));
        }
    }

    @Transactional
    public List<MemberAddResultDto> addMembers(User caller, Long classId, List<String> usernames) {
        if (caller == null) throw ServiceException.unauthorized("Authentication required");
        if (caller.getRole() != Role.TEACHER && caller.getRole() != Role.ADMIN)
            throw ServiceException.forbidden("Teacher or admin access required");
        if (usernames == null) throw ServiceException.badRequest("Usernames are required");
        if (usernames.size() > 100) throw ServiceException.badRequest("At most 100 usernames may be added per request");
        SchoolClass schoolClass = requireManageAccess(caller, classId);
        if (schoolClass.isArchived()) throw ServiceException.conflict("Archived class is read-only");

        List<MemberAddResultDto> results = new java.util.ArrayList<>(usernames.size());
        for (String rawUsername : usernames) {
            String username = rawUsername == null ? "" : rawUsername.trim();
            if (username.isEmpty()) { results.add(new MemberAddResultDto(rawUsername, "not_found")); continue; }
            var user = submissionRepository.findUserByUsername(username);
            if (user.isEmpty()) { results.add(new MemberAddResultDto(username, "not_found")); continue; }
            User student = user.get();
            if (student.getRole() != Role.STUDENT) { results.add(new MemberAddResultDto(username, "not_a_student")); continue; }
            if (!student.isActive()) { results.add(new MemberAddResultDto(username, "inactive")); continue; }
            if (memberRepository.existsByClassIdAndStudentId(classId, student.getId())) {
                results.add(new MemberAddResultDto(username, "already_member"));
                continue;
            }
            memberRepository.save(new ClassMember(schoolClass, student));
            results.add(new MemberAddResultDto(username, "added"));
        }
        return List.copyOf(results);
    }

    @Transactional
    public ClassDto reassignTeacher(User caller, Long classId, Long newTeacherId) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.ADMIN) {
            throw ServiceException.forbidden("Only admins can reassign class teachers");
        }
        if (newTeacherId == null) {
            throw ServiceException.badRequest("Teacher ID is required");
        }
        SchoolClass schoolClass = classRepository.findByIdWithDetails(classId)
                .orElseThrow(() -> ServiceException.notFound("Class not found"));
        if (schoolClass.isArchived()) {
            throw ServiceException.badRequest("Archived class is read-only");
        }
        User newTeacher = submissionRepository.findUserById(newTeacherId)
                .orElseThrow(() -> ServiceException.notFound("Teacher not found"));
        if (newTeacher.getRole() != Role.TEACHER && newTeacher.getRole() != Role.ADMIN) {
            throw ServiceException.badRequest("Target user must be a teacher");
        }
        if (classRepository.existsByTeacherIdAndNameIgnoreCase(newTeacher.getId(), schoolClass.getName(), schoolClass.getId())) {
            throw ServiceException.conflict("Target teacher already has a class with this name");
        }
        schoolClass.setTeacher(newTeacher);
        SchoolClass saved = classRepository.save(schoolClass);
        long count = memberRepository.countByClassId(saved.getId());
        return toDto(saved, count, true);
    }

    @Transactional
    public ClassDto joinByCode(User caller, String rawCode) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students can join classes by code");
        }
        String normalized = JoinCodeGenerator.normalize(rawCode);
        if (normalized.length() != JoinCodeGenerator.CODE_LENGTH) {
            throw ServiceException.notFound("Invalid or expired join code");
        }
        SchoolClass schoolClass = classRepository.findByJoinCode(normalized)
                .orElseThrow(() -> ServiceException.notFound("Invalid or expired join code"));
        if (schoolClass.isArchived()) {
            throw ServiceException.notFound("Invalid or expired join code");
        }

        if (!memberRepository.existsByClassIdAndStudentId(schoolClass.getId(), caller.getId())) {
            memberRepository.save(new ClassMember(schoolClass, caller));
        }

        long count = memberRepository.countByClassId(schoolClass.getId());
        return toDto(schoolClass, count, false);
    }

    public List<ClassDto> listMyClasses(User caller) {
        if (caller == null) {
            throw ServiceException.unauthorized("Authentication required");
        }
        if (caller.getRole() != Role.STUDENT) {
            throw ServiceException.forbidden("Only students have personal class enrollments");
        }
        List<SchoolClass> classes = classRepository.findByStudentId(caller.getId());
        return toDtoList(classes, false);
    }

    private List<ClassDto> toDtoList(List<SchoolClass> classes, boolean includeCode) {
        List<Long> ids = classes.stream().map(SchoolClass::getId).toList();
        Map<Long, Long> counts = memberRepository.countByClassIds(ids);
        return classes.stream()
                .map(c -> toDto(c, counts.getOrDefault(c.getId(), 0L), includeCode))
                .toList();
    }

    private static ClassDto toDto(SchoolClass c, long studentCount, boolean includeCode) {
        return new ClassDto(
                c.getId(),
                c.getName(),
                c.getSubject().getId(),
                c.getSubject().getName(),
                c.getTeacher().getId(),
                c.getTeacher().getUsername(),
                includeCode ? JoinCodeGenerator.formatForDisplay(c.getJoinCode()) : null,
                c.isArchived(),
                studentCount,
                c.getCreatedAt()
        );
    }

    private static String validateClassName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw ServiceException.badRequest("Class name is required");
        }
        String trimmed = rawName.trim();
        if (trimmed.length() > 100) {
            throw ServiceException.badRequest("Class name must be at most 100 characters");
        }
        return trimmed;
    }
}
