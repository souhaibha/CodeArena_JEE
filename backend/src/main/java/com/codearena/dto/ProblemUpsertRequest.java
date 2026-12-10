package com.codearena.dto;

import com.codearena.model.Difficulty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class ProblemUpsertRequest {

    @NotBlank(message = "Title is required")
    @Size(min = 3, max = 150, message = "Title must be between 3 and 150 characters")
    private String title;

    @NotBlank(message = "Problem statement is required")
    @Size(min = 10, max = 50000, message = "Statement must be between 10 and 50000 characters")
    private String statement;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    @Min(value = 250, message = "Time limit must be at least 250 ms")
    @Max(value = 15000, message = "Time limit must not exceed 15000 ms")
    private Integer timeLimitMs = 2000;

    @Min(value = 32, message = "Memory limit must be at least 32 MB")
    @Max(value = 256, message = "Memory limit must not exceed 256 MB")
    private Integer memoryLimitMb = 256;

    private List<String> tags;

    @Valid
    private List<TestCaseUpsertRequest> testCases;

    public ProblemUpsertRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getStatement() {
        return statement;
    }

    public void setStatement(String statement) {
        this.statement = statement;
    }

    public Difficulty getDifficulty() {
        return difficulty;
    }

    public void setDifficulty(Difficulty difficulty) {
        this.difficulty = difficulty;
    }

    public Integer getTimeLimitMs() {
        return timeLimitMs;
    }

    public void setTimeLimitMs(Integer timeLimitMs) {
        this.timeLimitMs = timeLimitMs;
    }

    public Integer getMemoryLimitMb() {
        return memoryLimitMb;
    }

    public void setMemoryLimitMb(Integer memoryLimitMb) {
        this.memoryLimitMb = memoryLimitMb;
    }

    public List<String> getTags() {
        return tags;
    }

    public void setTags(List<String> tags) {
        this.tags = tags;
    }

    public List<TestCaseUpsertRequest> getTestCases() {
        return testCases;
    }

    public void setTestCases(List<TestCaseUpsertRequest> testCases) {
        this.testCases = testCases;
    }
}
