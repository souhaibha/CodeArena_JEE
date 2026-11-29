package com.codearena.judge;

import java.util.Arrays;
import java.util.stream.Collectors;

final class OutputComparator {
    private OutputComparator() {
    }

    static boolean matches(String actual, String expected) {
        return normalize(actual).equals(normalize(expected));
    }

    private static String normalize(String output) {
        String lineEndings = output.replace("\r\n", "\n").replace('\r', '\n');
        return Arrays.stream(lineEndings.split("\n", -1))
                .map(String::stripTrailing)
                .collect(Collectors.joining("\n"))
                .stripTrailing();
    }
}
