package com.codearena.dto;

public record ExtractSourceRequest(
        String fileName,
        String mimeType,
        String base64Content
) {
}
