package com.foodhub.userservice.controller;

import com.foodhub.userservice.dto.AddressRequest;
import com.foodhub.userservice.dto.AddressResponse;
import com.foodhub.userservice.dto.UserResponse;
import com.foodhub.userservice.security.JwtService;
import com.foodhub.userservice.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final JwtService jwtService;

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getProfile(@RequestHeader("Authorization") String authHeader) {
        UUID userId = extractUserId(authHeader);
        return ResponseEntity.ok(userService.getProfile(userId));
    }

    @PostMapping("/me/addresses")
    public ResponseEntity<AddressResponse> addAddress(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody AddressRequest request) {
        UUID userId = extractUserId(authHeader);
        return ResponseEntity.ok(userService.addAddress(userId, request));
    }

    private UUID extractUserId(String authHeader) {
        String token = authHeader.substring(7);
        return jwtService.extractUserId(token);
    }
}
