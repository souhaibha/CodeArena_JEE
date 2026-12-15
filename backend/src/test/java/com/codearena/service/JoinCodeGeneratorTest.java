package com.codearena.service;

import org.junit.jupiter.api.Test;

import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class JoinCodeGeneratorTest {

    @Test
    void generatedCodesAreEightCharsWithoutAmbiguousCharacters() {
        JoinCodeGenerator generator = new JoinCodeGenerator();
        for (int i = 0; i < 100; i++) {
            String code = generator.generate();
            assertEquals(8, code.length());
            for (char c : code.toCharArray()) {
                assertNotEquals('0', c);
                assertNotEquals('O', c);
                assertNotEquals('1', c);
                assertNotEquals('I', c);
                assertNotEquals('L', c);
                assertTrue(JoinCodeGenerator.ALPHABET.indexOf(c) >= 0);
            }
        }
    }

    @Test
    void generateUniqueRetriesOnCollision() {
        JoinCodeGenerator generator = new JoinCodeGenerator();
        AtomicInteger checks = new AtomicInteger(0);
        String code = generator.generateUnique(candidate -> checks.getAndIncrement() < 2);
        assertEquals(8, code.length());
        assertEquals(3, checks.get());
    }

    @Test
    void normalizeAndFormatHandleDashesWhitespaceAndCase() {
        assertEquals("ABCD2345", JoinCodeGenerator.normalize(" abcd-2345 "));
        assertEquals("ABCD-2345", JoinCodeGenerator.formatForDisplay("abcd2345"));
        assertEquals("ABCD-2345", JoinCodeGenerator.formatForDisplay("ab-cd-23-45"));
        assertEquals("", JoinCodeGenerator.normalize(null));
    }
}
