package com.codearena.dto;

import com.codearena.model.Verdict;

import java.time.LocalDateTime;

public record ClassSubmissionActivityDto(String studentUsername, String problemTitle, String language,
                                         Verdict verdict, int passedCount, int totalCount,
                                         LocalDateTime submittedAt) { }
