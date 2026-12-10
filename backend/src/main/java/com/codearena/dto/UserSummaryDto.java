package com.codearena.dto;

import com.codearena.model.Role;
import com.codearena.model.User;

public record UserSummaryDto(
        Long id,
        String username,
        String email,
        Role role,
        boolean active
) {
    public static UserSummaryDto from(User user) {
        return new UserSummaryDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.isActive()
        );
    }
}
