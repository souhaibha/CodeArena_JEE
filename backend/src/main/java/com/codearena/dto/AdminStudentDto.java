package com.codearena.dto;

import java.util.List;

public record AdminStudentDto(Long studentId, String username, String email, List<ClassLabelDto> classes) { }
