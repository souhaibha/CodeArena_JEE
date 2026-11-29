package com.codearena.judge;

record LanguageConfig(String image, String sourceFile, String entrypoint) {
    private static final LanguageConfig JAVA = new LanguageConfig(
            "codearena-runner-java:local", "Main.java", "/usr/local/bin/codearena-run");

    static LanguageConfig forCode(String code) {
        if ("java".equalsIgnoreCase(code)) {
            return JAVA;
        }
        throw new IllegalArgumentException("Unsupported language: " + code);
    }
}
