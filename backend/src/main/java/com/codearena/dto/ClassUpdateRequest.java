package com.codearena.dto;

public record ClassUpdateRequest(String name, Boolean archived, Boolean regenerateCode) {
}
