package com.codearena.judge;

record LanguageConfig(String image, String sourceFile, String entrypoint) {
    private static final LanguageConfig JAVA = new LanguageConfig(
            "codearena-runner-java:local", "Main.java", "/usr/local/bin/codearena-run");
    private static final LanguageConfig PYTHON = new LanguageConfig(
            "codearena-runner-python:local", "solution.py", "/usr/local/bin/codearena-python-run");

    static LanguageConfig forCode(String code) {
        if ("java".equalsIgnoreCase(code)) {
            return JAVA;
        }
        if ("python".equalsIgnoreCase(code)) {
            return PYTHON;
        }
        throw new IllegalArgumentException("Unsupported language: " + code);
    }
}
