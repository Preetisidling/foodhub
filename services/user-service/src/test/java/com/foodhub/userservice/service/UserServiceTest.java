package com.foodhub.userservice.service;

import com.foodhub.userservice.dto.AuthResponse;
import com.foodhub.userservice.dto.LoginRequest;
import com.foodhub.userservice.dto.RegisterRequest;
import com.foodhub.userservice.entity.Role;
import com.foodhub.userservice.entity.User;
import com.foodhub.userservice.repository.UserRepository;
import com.foodhub.userservice.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    private RegisterRequest registerRequest;

    @BeforeEach
    void setUp() {
        registerRequest = new RegisterRequest(
            "test@example.com", "password123", "Test User", "1234567890", Role.CUSTOMER
        );
    }

    @Test
    void register_withValidRequest_returnsAuthResponse() {
        UUID userId = UUID.randomUUID();
        User savedUser = User.builder()
            .id(userId)
            .email("test@example.com")
            .name("Test User")
            .role(Role.CUSTOMER)
            .build();

        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("password123")).thenReturn("encoded_password");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(jwtService.generateToken("test@example.com", userId, Role.CUSTOMER)).thenReturn("jwt_token");

        AuthResponse response = userService.register(registerRequest);

        assertThat(response.token()).isEqualTo("jwt_token");
        assertThat(response.email()).isEqualTo("test@example.com");
        assertThat(response.name()).isEqualTo("Test User");
        assertThat(response.role()).isEqualTo(Role.CUSTOMER);
    }

    @Test
    void register_withExistingEmail_throwsException() {
        when(userRepository.findByEmail("test@example.com"))
            .thenReturn(Optional.of(User.builder().build()));

        assertThatThrownBy(() -> userService.register(registerRequest))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("Email already registered");
    }

    @Test
    void login_withValidCredentials_returnsAuthResponse() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
            .id(userId)
            .email("test@example.com")
            .password("encoded_password")
            .name("Test User")
            .role(Role.CUSTOMER)
            .build();

        LoginRequest loginRequest = new LoginRequest("test@example.com", "password123");

        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded_password")).thenReturn(true);
        when(jwtService.generateToken("test@example.com", userId, Role.CUSTOMER)).thenReturn("jwt_token");

        AuthResponse response = userService.login(loginRequest);

        assertThat(response.token()).isEqualTo("jwt_token");
        assertThat(response.email()).isEqualTo("test@example.com");
    }

    @Test
    void login_withInvalidPassword_throwsException() {
        User user = User.builder()
            .email("test@example.com")
            .password("encoded_password")
            .build();

        LoginRequest loginRequest = new LoginRequest("test@example.com", "wrong_password");

        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong_password", "encoded_password")).thenReturn(false);

        assertThatThrownBy(() -> userService.login(loginRequest))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("Invalid credentials");
    }
}
