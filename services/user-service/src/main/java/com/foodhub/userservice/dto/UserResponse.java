package com.foodhub.userservice.dto;

import com.foodhub.userservice.entity.Role;
import java.util.List;
import java.util.UUID;

public record UserResponse(
    UUID id,
    String email,
    String name,
    String phone,
    Role role,
    List<AddressResponse> addresses
) {}
