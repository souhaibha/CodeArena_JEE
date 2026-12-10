package com.codearena.dto;

import com.codearena.model.Language;

public record LanguageDto(Long id, String code, String name, String fileName) {
    public static LanguageDto from(Language language) {
        return new LanguageDto(
                language.getId(),
                language.getCode(),
                language.getName(),
                language.getFileName()
        );
    }
}
