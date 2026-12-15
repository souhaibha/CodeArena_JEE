package com.codearena.service;

import com.codearena.dto.ClassUpdateRequest;
import com.codearena.model.ClassMember;
import com.codearena.model.ClassMemberId;
import com.codearena.model.Role;
import com.codearena.model.SchoolClass;
import com.codearena.model.Subject;
import com.codearena.model.User;
import com.codearena.repository.ClassMemberRepository;
import com.codearena.repository.ClassRepository;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class ClassJoinLifecycleTest {
    private static final Long CLASS_ID = 41L;
    private static final String OLD_CODE = "ABCD2345";
    private final User owner = user("teacher", Role.TEACHER, 8L);
    private final User student = user("student", Role.STUDENT, 9L);
    private final Subject subject = new Subject("Math");
    private final SchoolClass schoolClass = schoolClass(false);
    private final MemoryClasses classes = new MemoryClasses(schoolClass);
    private final MemoryMembers members = new MemoryMembers();
    private final ClassService service = new ClassService(classes, members, null, null, null,
            new SequencedJoinCodeGenerator("NEWC2345"));

    @Test
    void regeneratingCodeInvalidatesOldCodeWithGenericNotFound() {
        service.updateClass(owner, CLASS_ID, new ClassUpdateRequest(null, null, true));
        assertNotEquals(OLD_CODE, schoolClass.getJoinCode());

        ServiceException failure = assertThrows(ServiceException.class,
                () -> service.joinByCode(student, OLD_CODE));
        assertGenericJoinNotFound(failure);
    }

    @Test
    void wrongAndArchivedCodesUseTheSameGenericNotFound() {
        ServiceException wrongCode = assertThrows(ServiceException.class,
                () -> service.joinByCode(student, "ZZZZZZZZ"));
        assertGenericJoinNotFound(wrongCode);

        schoolClass.setArchived(true);
        ServiceException archived = assertThrows(ServiceException.class,
                () -> service.joinByCode(student, OLD_CODE));
        assertGenericJoinNotFound(archived);
        assertEquals(wrongCode.getMessage(), archived.getMessage());
    }

    @Test
    void joiningTwiceLeavesExactlyOneMembershipRow() {
        service.joinByCode(student, OLD_CODE);
        service.joinByCode(student, OLD_CODE);

        assertEquals(1, members.rows.size());
        assertEquals(new ClassMemberId(CLASS_ID, student.getId()), members.rows.get(0).getId());
    }

    @Test
    void codeLookupIsCaseInsensitiveAndAcceptsOptionalDash() {
        service.joinByCode(student, "aBcD-2345");
        service.joinByCode(student, "ABCD2345");

        assertEquals(1, members.rows.size());
    }

    private static void assertGenericJoinNotFound(ServiceException ex) {
        assertEquals(404, ex.getStatus().getStatusCode());
        assertEquals("Invalid or expired join code", ex.getMessage());
    }

    private SchoolClass schoolClass(boolean archived) {
        subject.setId(3L);
        SchoolClass result = new SchoolClass("Geometry", subject, owner, OLD_CODE);
        result.setId(CLASS_ID);
        result.setArchived(archived);
        return result;
    }

    private static User user(String username, Role role, Long id) {
        User result = new User(username, username + "@example.test", "hash", role);
        result.setId(id);
        return result;
    }

    private static final class MemoryClasses extends ClassRepository {
        private final SchoolClass value;

        private MemoryClasses(SchoolClass value) {
            this.value = value;
        }

        @Override
        public Optional<SchoolClass> findByIdWithDetails(Long id) {
            return CLASS_ID.equals(id) ? Optional.of(value) : Optional.empty();
        }

        @Override
        public Optional<SchoolClass> findByJoinCode(String code) {
            return code != null && JoinCodeGenerator.normalize(code)
                    .equals(JoinCodeGenerator.normalize(value.getJoinCode())) ? Optional.of(value) : Optional.empty();
        }

        @Override
        public boolean existsByJoinCode(String code) {
            return code != null && JoinCodeGenerator.normalize(code)
                    .equals(JoinCodeGenerator.normalize(value.getJoinCode()));
        }

        @Override
        public boolean existsByTeacherIdAndNameIgnoreCase(Long teacherId, String name, Long excludeId) {
            return false;
        }

        @Override
        public SchoolClass save(SchoolClass schoolClass) {
            return schoolClass;
        }
    }

    private static final class MemoryMembers extends ClassMemberRepository {
        private final List<ClassMember> rows = new ArrayList<>();

        @Override
        public boolean existsByClassIdAndStudentId(Long classId, Long studentId) {
            return rows.stream().anyMatch(m -> m.getId().getClassId().equals(classId)
                    && m.getId().getStudentId().equals(studentId));
        }

        @Override
        public ClassMember save(ClassMember member) {
            if (!existsByClassIdAndStudentId(member.getId().getClassId(), member.getId().getStudentId())) {
                rows.add(member);
            }
            return member;
        }

        @Override
        public long countByClassId(Long classId) {
            return rows.stream().filter(m -> m.getId().getClassId().equals(classId)).count();
        }
    }

    private static final class SequencedJoinCodeGenerator extends JoinCodeGenerator {
        private final List<String> codes;
        private int next;

        private SequencedJoinCodeGenerator(String... codes) {
            this.codes = List.of(codes);
        }

        @Override
        public String generate() {
            return codes.get(next++);
        }
    }
}
