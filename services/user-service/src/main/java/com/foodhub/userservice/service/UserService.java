package com.foodhub.userservice.service;

import com.foodhub.userservice.dto.*;
import com.foodhub.userservice.entity.Address;
import com.foodhub.userservice.entity.User;
import com.foodhub.userservice.repository.UserRepository;
import com.foodhub.userservice.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.email()).isPresent()) {
            throw new IllegalArgumentException("Email already registered");
        }

        User user = User.builder()
            .email(request.email())
            .password(passwordEncoder.encode(request.password()))
            .name(request.name())
            .phone(request.phone())
            .role(request.role())
            .build();

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved.getEmail(), saved.getId(), saved.getRole());

        return new AuthResponse(token, saved.getId(), saved.getEmail(), saved.getName(), saved.getRole());
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new IllegalArgumentException("Invalid credentials"));

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new IllegalArgumentException("Invalid credentials");
        }

        String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole());
        return new AuthResponse(token, user.getId(), user.getEmail(), user.getName(), user.getRole());
    }

    public UserResponse getProfile(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found"));

        var addresses = user.getAddresses().stream()
            .map(a -> new AddressResponse(a.getId(), a.getStreet(), a.getCity(),
                a.getState(), a.getZipCode(), a.getLabel(), a.isDefault()))
            .toList();

        return new UserResponse(user.getId(), user.getEmail(), user.getName(),
            user.getPhone(), user.getRole(), addresses);
    }

    @Transactional
    public AddressResponse addAddress(UUID userId, AddressRequest request) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Address address = Address.builder()
            .street(request.street())
            .city(request.city())
            .state(request.state())
            .zipCode(request.zipCode())
            .label(request.label())
            .isDefault(request.isDefault())
            .user(user)
            .build();

        user.getAddresses().add(address);
        userRepository.save(user);

        Address saved = user.getAddresses().get(user.getAddresses().size() - 1);
        return new AddressResponse(saved.getId(), saved.getStreet(), saved.getCity(),
            saved.getState(), saved.getZipCode(), saved.getLabel(), saved.isDefault());
    }
}
