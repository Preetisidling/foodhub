package com.foodhub.userservice.dto;

import com.foodhub.userservice.entity.Role;
import java.util.UUID;

public record AuthResponse(
    String token,
    UUID userId,
    String email,
    String name,
    Role role
) {}
