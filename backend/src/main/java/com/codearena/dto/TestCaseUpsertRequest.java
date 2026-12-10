package com.codearena.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class TestCaseUpsertRequest {

    @NotNull(message = "Test input is required (can be empty string)")
    @Size(max = 65536, message = "Test input exceeds 64 KB")
    private String input;

    @NotNull(message = "Expected output is required")
    @Size(max = 65536, message = "Expected output exceeds 64 KB")
    private String expectedOutput;

    private boolean visible;

    private Integer position;

    public TestCaseUpsertRequest() {
    }

    public String getInput() {
        return input;
    }

    public void setInput(String input) {
        this.input = input;
    }

    public String getExpectedOutput() {
        return expectedOutput;
    }

    public void setExpectedOutput(String expectedOutput) {
        this.expectedOutput = expectedOutput;
    }

    public boolean isVisible() {
        return visible;
    }

    public void setVisible(boolean visible) {
        this.visible = visible;
    }

    public Integer getPosition() {
        return position;
    }

    public void setPosition(Integer position) {
        this.position = position;
    }
}
