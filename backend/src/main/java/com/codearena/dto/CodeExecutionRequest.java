package com.codearena.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CodeExecutionRequest {

    @NotBlank(message = "Language code is required (e.g. java, python)")
    @Size(max = 20, message = "Language code is too long")
    private String languageCode;

    @NotBlank(message = "Source code cannot be empty")
    @Size(max = 65536, message = "Source code exceeds maximum allowed size (64 KB)")
    private String sourceCode;

    public CodeExecutionRequest() {
    }

    public String getLanguageCode() {
        return languageCode;
    }

    public void setLanguageCode(String languageCode) {
        this.languageCode = languageCode;
    }

    public String getSourceCode() {
        return sourceCode;
    }

    public void setSourceCode(String sourceCode) {
        this.sourceCode = sourceCode;
    }
}
