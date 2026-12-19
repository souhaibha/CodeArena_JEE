package com.codearena.startup;

import com.codearena.model.Problem;
import com.codearena.model.ProblemStatus;
import com.codearena.model.Role;
import com.codearena.model.Tag;
import com.codearena.model.TestCase;
import com.codearena.model.User;
import com.codearena.repository.ProblemRepository;
import com.codearena.repository.TagRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SeedProblemsTest {

    @Mock
    private ProblemRepository problemRepository;
    @Mock
    private TagRepository tagRepository;

    @InjectMocks
    private SeedProblems seedProblems;

    @Test
    void seedIfEmptySkipsWhenDatabaseAlreadyContainsProblems() {
        when(problemRepository.countAll()).thenReturn(3L);
        User teacher = new User("teacher", "teacher@codearena.edu", "hash", Role.TEACHER);

        int inserted = seedProblems.seedIfEmpty(teacher);

        assertEquals(0, inserted);
        verify(problemRepository, never()).save(any());
        verifyNoInteractions(tagRepository);
    }

    @Test
    void seedIfEmptyCreatesAllTwelveValidPublishedProblemsWithVisibleAndHiddenTests() {
        when(problemRepository.countAll()).thenReturn(0L);
        when(tagRepository.findOrCreate(anyString())).thenAnswer(inv -> new Tag(inv.getArgument(0)));
        when(problemRepository.save(any(Problem.class))).thenAnswer(inv -> inv.getArgument(0));

        User teacher = new User("teacher", "teacher@codearena.edu", "hash", Role.TEACHER);
        teacher.setId(2L);

        int inserted = seedProblems.seedIfEmpty(teacher);

        assertEquals(12, inserted);

        ArgumentCaptor<Problem> captor = ArgumentCaptor.forClass(Problem.class);
        verify(problemRepository, times(12)).save(captor.capture());

        List<Problem> saved = captor.getAllValues();
        Set<String> slugs = new HashSet<>();
        for (Problem p : saved) {
            assertNotNull(p.getTitle());
            assertFalse(p.getTitle().isBlank());
            assertTrue(slugs.add(p.getSlug()), "Duplicate seed slug: " + p.getSlug());
            assertEquals(ProblemStatus.PUBLISHED, p.getStatus());
            assertNotNull(p.getPublishedAt());
            assertSame(teacher, p.getAuthor());
            assertTrue(p.getTimeLimitMs() >= 250 && p.getTimeLimitMs() <= 15000);
            assertTrue(p.getMemoryLimitMb() >= 32 && p.getMemoryLimitMb() <= 256);
            assertEquals(p.getDifficulty().getDefaultPoints(), p.getPoints());
            assertFalse(p.getTags().isEmpty(), "Seed problem must have at least one tag: " + p.getSlug());

            long visibleCount = p.getTestCases().stream().filter(TestCase::isVisible).count();
            long hiddenCount = p.getTestCases().size() - visibleCount;
            assertTrue(visibleCount >= 1, "Seed problem must have >= 1 visible sample test: " + p.getSlug());
            assertTrue(hiddenCount >= 1, "Seed problem must have >= 1 hidden test: " + p.getSlug());
        }
    }
}
