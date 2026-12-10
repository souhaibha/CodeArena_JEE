package com.codearena.dto;

import com.codearena.model.Submission;
import com.codearena.model.SubmissionStatus;
import com.codearena.model.Verdict;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record SubmissionDetailDto(
        Long id,
        Long problemId,
        String problemTitle,
        String problemSlug,
        Long userId,
        String username,
        String languageCode,
        String languageName,
        String sourceCode,
        SubmissionStatus status,
        Verdict verdict,
        int passedCount,
        int totalCount,
        Integer runtimeMs,
        Integer memoryKb,
        String compileOutput,
        LocalDateTime createdAt,
        LocalDateTime finishedAt,
        List<TestResultDto> testResults
) {
    public static SubmissionDetailDto from(Submission submission) {
        List<TestResultDto> results = submission.getTestResults().stream()
                .sorted(Comparator.comparingInt(tr -> tr.getTestCase().getPosition()))
                .map(TestResultDto::from)
                .toList();
        return new SubmissionDetailDto(
                submission.getId(),
                submission.getProblem().getId(),
                submission.getProblem().getTitle(),
                submission.getProblem().getSlug(),
                submission.getUser().getId(),
                submission.getUser().getUsername(),
                submission.getLanguage().getCode(),
                submission.getLanguage().getName(),
                submission.getSourceCode(),
                submission.getStatus(),
                submission.getVerdict(),
                submission.getPassedCount(),
                submission.getTotalCount(),
                submission.getRuntimeMs(),
                submission.getMemoryKb(),
                submission.getCompileOutput(),
                submission.getCreatedAt(),
                submission.getFinishedAt(),
                results
        );
    }
}
