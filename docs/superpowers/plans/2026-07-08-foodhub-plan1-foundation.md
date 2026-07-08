# FoodHub Plan 1: Foundation + User Service

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up the monorepo structure, Docker Compose infrastructure (PostgreSQL, MongoDB, Redis, Kafka), and implement the User Service with JWT authentication.

**Architecture:** Monorepo with services/ directory. User Service is a Spring Boot 3.x app with PostgreSQL, exposing REST APIs for registration, login (JWT), profile, and address management. Docker Compose runs all infrastructure containers.

**Tech Stack:** Java 17, Spring Boot 3.2, Spring Security, PostgreSQL 15, Docker, Apache Kafka (KRaft via bitnami/kafka)

## Global Constraints

- Java 17, Spring Boot 3.2.x
- Python 3.11, FastAPI 0.104+
- React 18, Node 20 LTS
- PostgreSQL 15, MongoDB 7, Redis 7
- Apache Kafka (bitnami/kafka KRaft mode — no Zookeeper)
- Docker Compose v2 format
- All services communicate via `foodhub-network` Docker bridge
- JWT tokens signed with HS256, secret via environment variable
- No hardcoded secrets — all config via environment variables

---

### Task 1: Project Scaffolding + Docker Compose Infrastructure

**Files:**
- Create: `/Users/preeti.sidling/Documents/repos/foodhub/.gitignore`
- Create: `/Users/preeti.sidling/Documents/repos/foodhub/docker-compose.yml`
- Create: `/Users/preeti.sidling/Documents/repos/foodhub/README.md`

**Interfaces:**
- Consumes: nothing (first task)
- Produces: Docker Compose infrastructure (PostgreSQL on :5432, MongoDB on :27017, Redis on :6379, Kafka on :9092) accessible from host and between containers via `foodhub-network`

- [ ] **Step 1: Initialize git repo and create .gitignore**

```bash
cd /Users/preeti.sidling/Documents/repos/foodhub
git init
```

Create `.gitignore`:

```gitignore
# Java
target/
*.class
*.jar
.idea/
*.iml

# Python
__pycache__/
*.pyc
.venv/
venv/
.env

# Node
node_modules/
dist/
build/
.env.local

# Docker
.docker/

# OS
.DS_Store
Thumbs.db
```

- [ ] **Step 2: Create docker-compose.yml with infrastructure services**

```yaml
version: "3.9"

services:
  postgresql:
    image: postgres:15
    container_name: foodhub-postgres
    environment:
      POSTGRES_USER: foodhub
      POSTGRES_PASSWORD: foodhub_pass
      POSTGRES_DB: userdb
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./scripts/init-databases.sql:/docker-entrypoint-initdb.d/init-databases.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U foodhub"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network

  mongodb:
    image: mongo:7
    container_name: foodhub-mongo
    environment:
      MONGO_INITDB_ROOT_USERNAME: foodhub
      MONGO_INITDB_ROOT_PASSWORD: foodhub_pass
      MONGO_INITDB_DATABASE: restaurantdb
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network

  redis:
    image: redis:7-alpine
    container_name: foodhub-redis
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network

  kafka:
    image: bitnami/kafka:3.6
    container_name: foodhub-kafka
    environment:
      KAFKA_CFG_NODE_ID: 1
      KAFKA_CFG_PROCESS_ROLES: broker,controller
      KAFKA_CFG_CONTROLLER_QUORUM_VOTERS: 1@kafka:9093
      KAFKA_CFG_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093,EXTERNAL://:9094
      KAFKA_CFG_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092,EXTERNAL://localhost:9094
      KAFKA_CFG_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,EXTERNAL:PLAINTEXT
      KAFKA_CFG_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_CFG_AUTO_CREATE_TOPICS_ENABLE: "true"
    ports:
      - "9094:9094"
    volumes:
      - kafka_data:/bitnami/kafka
    healthcheck:
      test: ["CMD-SHELL", "kafka-topics.sh --bootstrap-server localhost:9092 --list"]
      interval: 15s
      timeout: 10s
      retries: 5
    networks:
      - foodhub-network

volumes:
  postgres_data:
  mongo_data:
  redis_data:
  kafka_data:

networks:
  foodhub-network:
    driver: bridge
```

- [ ] **Step 3: Create init-databases.sql for multiple PostgreSQL databases**

Create `scripts/init-databases.sql`:

```sql
CREATE DATABASE orderdb;
GRANT ALL PRIVILEGES ON DATABASE orderdb TO foodhub;
```

- [ ] **Step 4: Create minimal README.md**

```markdown
# FoodHub — Microservices Food Delivery Platform

A fullstack microservices demo showcasing React, Spring Boot, FastAPI, PostgreSQL, MongoDB, Redis, Kafka, and Docker.

## Quick Start

```bash
docker-compose up --build
```

## Architecture

See `docs/` for full design documentation.
```

- [ ] **Step 5: Verify infrastructure starts**

```bash
docker-compose up -d
docker-compose ps
```

Expected: All 4 containers (postgresql, mongodb, redis, kafka) show "healthy" status.

```bash
docker-compose down
```

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: project scaffolding with Docker Compose infrastructure"
```

---

### Task 2: User Service — Project Setup + Entity Layer

**Files:**
- Create: `services/user-service/pom.xml`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/UserServiceApplication.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/entity/User.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/entity/Address.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/entity/Role.java`
- Create: `services/user-service/src/main/resources/application.yml`
- Create: `services/user-service/Dockerfile`
- Create: `services/user-service/.dockerignore`

**Interfaces:**
- Consumes: PostgreSQL on `foodhub-network:5432`, database `userdb`
- Produces: JPA entities (`User`, `Address`, `Role` enum), Spring Boot app entry point, Dockerfile

- [ ] **Step 1: Create pom.xml**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.2.5</version>
        <relativePath/>
    </parent>

    <groupId>com.foodhub</groupId>
    <artifactId>user-service</artifactId>
    <version>1.0.0</version>
    <name>user-service</name>

    <properties>
        <java.version>17</java.version>
        <jjwt.version>0.12.5</jjwt.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>${jjwt.version}</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <!-- Test -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>com.h2database</groupId>
            <artifactId>h2</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

- [ ] **Step 2: Create application entry point**

`services/user-service/src/main/java/com/foodhub/userservice/UserServiceApplication.java`:

```java
package com.foodhub.userservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class UserServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(UserServiceApplication.class, args);
    }
}
```

- [ ] **Step 3: Create Role enum**

`services/user-service/src/main/java/com/foodhub/userservice/entity/Role.java`:

```java
package com.foodhub.userservice.entity;

public enum Role {
    CUSTOMER,
    RESTAURANT_OWNER
}
```

- [ ] **Step 4: Create User entity**

`services/user-service/src/main/java/com/foodhub/userservice/entity/User.java`:

```java
package com.foodhub.userservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String name;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Address> addresses = new ArrayList<>();

    @Column(updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
```

- [ ] **Step 5: Create Address entity**

`services/user-service/src/main/java/com/foodhub/userservice/entity/Address.java`:

```java
package com.foodhub.userservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "addresses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Address {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String street;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String state;

    @Column(nullable = false)
    private String zipCode;

    private String label;

    @Column(nullable = false)
    @Builder.Default
    private boolean isDefault = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
}
```

- [ ] **Step 6: Create application.yml**

`services/user-service/src/main/resources/application.yml`:

```yaml
server:
  port: 8081

spring:
  application:
    name: user-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:${DB_PORT:5432}/userdb
    username: ${DB_USER:foodhub}
    password: ${DB_PASSWORD:foodhub_pass}
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: false
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect

app:
  jwt:
    secret: ${JWT_SECRET:my-super-secret-key-that-is-at-least-256-bits-long-for-hs256}
    expiration-ms: 86400000
```

- [ ] **Step 7: Create Dockerfile**

`services/user-service/Dockerfile`:

```dockerfile
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
```

`services/user-service/.dockerignore`:

```
target/
.idea/
*.iml
```

- [ ] **Step 8: Verify compilation**

```bash
cd services/user-service
mvn compile
```

Expected: BUILD SUCCESS

- [ ] **Step 9: Commit**

```bash
git add services/user-service/
git commit -m "feat(user-service): project setup with entity layer"
```

---

### Task 3: User Service — Repository + Service + JWT

**Files:**
- Create: `services/user-service/src/main/java/com/foodhub/userservice/repository/UserRepository.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/repository/AddressRepository.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/dto/RegisterRequest.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/dto/LoginRequest.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/dto/AuthResponse.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/dto/UserResponse.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/dto/AddressRequest.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/security/JwtService.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/security/JwtAuthFilter.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/security/SecurityConfig.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/service/UserService.java`
- Create: `services/user-service/src/test/java/com/foodhub/userservice/service/UserServiceTest.java`
- Create: `services/user-service/src/test/resources/application-test.yml`

**Interfaces:**
- Consumes: `User` entity, `Address` entity, `Role` enum from Task 2
- Produces:
  - `UserRepository.findByEmail(String email): Optional<User>`
  - `JwtService.generateToken(String email, UUID userId, Role role): String`
  - `JwtService.extractEmail(String token): String`
  - `JwtService.isTokenValid(String token): boolean`
  - `UserService.register(RegisterRequest): AuthResponse`
  - `UserService.login(LoginRequest): AuthResponse`
  - `UserService.getProfile(UUID userId): UserResponse`
  - `UserService.addAddress(UUID userId, AddressRequest): Address`

- [ ] **Step 1: Create test application config**

`services/user-service/src/test/resources/application-test.yml`:

```yaml
spring:
  datasource:
    url: jdbc:h2:mem:testdb
    driver-class-name: org.h2.Driver
  jpa:
    hibernate:
      ddl-auto: create-drop
    database-platform: org.hibernate.dialect.H2Dialect

app:
  jwt:
    secret: test-secret-key-that-is-at-least-256-bits-long-for-hs256-algorithm
    expiration-ms: 86400000
```

- [ ] **Step 2: Write failing test for UserService.register**

`services/user-service/src/test/java/com/foodhub/userservice/service/UserServiceTest.java`:

```java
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
```

- [ ] **Step 3: Run test to verify it fails**

```bash
cd services/user-service
mvn test -Dtest=UserServiceTest -Dspring.profiles.active=test
```

Expected: FAIL — classes don't exist yet.

- [ ] **Step 4: Create DTOs**

`services/user-service/src/main/java/com/foodhub/userservice/dto/RegisterRequest.java`:

```java
package com.foodhub.userservice.dto;

import com.foodhub.userservice.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RegisterRequest(
    @Email @NotBlank String email,
    @NotBlank String password,
    @NotBlank String name,
    String phone,
    @NotNull Role role
) {}
```

`services/user-service/src/main/java/com/foodhub/userservice/dto/LoginRequest.java`:

```java
package com.foodhub.userservice.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
    @Email @NotBlank String email,
    @NotBlank String password
) {}
```

`services/user-service/src/main/java/com/foodhub/userservice/dto/AuthResponse.java`:

```java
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
```

`services/user-service/src/main/java/com/foodhub/userservice/dto/UserResponse.java`:

```java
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
```

`services/user-service/src/main/java/com/foodhub/userservice/dto/AddressRequest.java`:

```java
package com.foodhub.userservice.dto;

import jakarta.validation.constraints.NotBlank;

public record AddressRequest(
    @NotBlank String street,
    @NotBlank String city,
    @NotBlank String state,
    @NotBlank String zipCode,
    String label,
    boolean isDefault
) {}
```

`services/user-service/src/main/java/com/foodhub/userservice/dto/AddressResponse.java`:

```java
package com.foodhub.userservice.dto;

import java.util.UUID;

public record AddressResponse(
    UUID id,
    String street,
    String city,
    String state,
    String zipCode,
    String label,
    boolean isDefault
) {}
```

- [ ] **Step 5: Create repositories**

`services/user-service/src/main/java/com/foodhub/userservice/repository/UserRepository.java`:

```java
package com.foodhub.userservice.repository;

import com.foodhub.userservice.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
}
```

`services/user-service/src/main/java/com/foodhub/userservice/repository/AddressRepository.java`:

```java
package com.foodhub.userservice.repository;

import com.foodhub.userservice.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface AddressRepository extends JpaRepository<Address, UUID> {
    List<Address> findByUserId(UUID userId);
}
```

- [ ] **Step 6: Create JwtService**

`services/user-service/src/main/java/com/foodhub/userservice/security/JwtService.java`:

```java
package com.foodhub.userservice.security;

import com.foodhub.userservice.entity.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtService {

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(String email, UUID userId, Role role) {
        return Jwts.builder()
            .subject(email)
            .claim("userId", userId.toString())
            .claim("role", role.name())
            .issuedAt(new Date())
            .expiration(new Date(System.currentTimeMillis() + expirationMs))
            .signWith(key)
            .compact();
    }

    public String extractEmail(String token) {
        return extractClaims(token).getSubject();
    }

    public UUID extractUserId(String token) {
        return UUID.fromString(extractClaims(token).get("userId", String.class));
    }

    public boolean isTokenValid(String token) {
        try {
            extractClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private Claims extractClaims(String token) {
        return Jwts.parser()
            .verifyWith(key)
            .build()
            .parseSignedClaims(token)
            .getPayload();
    }
}
```

- [ ] **Step 7: Create SecurityConfig and JwtAuthFilter**

`services/user-service/src/main/java/com/foodhub/userservice/security/JwtAuthFilter.java`:

```java
package com.foodhub.userservice.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        if (jwtService.isTokenValid(token)) {
            String email = jwtService.extractEmail(token);
            var claims = List.of(new SimpleGrantedAuthority("ROLE_USER"));
            var auth = new UsernamePasswordAuthenticationToken(email, null, claims);
            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        filterChain.doFilter(request, response);
    }
}
```

`services/user-service/src/main/java/com/foodhub/userservice/security/SecurityConfig.java`:

```java
package com.foodhub.userservice.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/actuator/**").permitAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

- [ ] **Step 8: Create UserService**

`services/user-service/src/main/java/com/foodhub/userservice/service/UserService.java`:

```java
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
```

- [ ] **Step 9: Run tests to verify they pass**

```bash
cd services/user-service
mvn test -Dtest=UserServiceTest -Dspring.profiles.active=test
```

Expected: All 4 tests PASS.

- [ ] **Step 10: Commit**

```bash
git add services/user-service/
git commit -m "feat(user-service): repository, service layer, JWT auth, and unit tests"
```

---

### Task 4: User Service — REST Controller + Integration Test

**Files:**
- Create: `services/user-service/src/main/java/com/foodhub/userservice/controller/AuthController.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/controller/UserController.java`
- Create: `services/user-service/src/main/java/com/foodhub/userservice/exception/GlobalExceptionHandler.java`
- Create: `services/user-service/src/test/java/com/foodhub/userservice/controller/AuthControllerTest.java`

**Interfaces:**
- Consumes: `UserService.register()`, `UserService.login()`, `UserService.getProfile()`, `UserService.addAddress()`
- Produces:
  - `POST /api/auth/register` — body: RegisterRequest → AuthResponse
  - `POST /api/auth/login` — body: LoginRequest → AuthResponse
  - `GET /api/users/me` — header: Authorization Bearer → UserResponse
  - `POST /api/users/me/addresses` — header: Authorization Bearer, body: AddressRequest → AddressResponse

- [ ] **Step 1: Write failing integration test**

`services/user-service/src/test/java/com/foodhub/userservice/controller/AuthControllerTest.java`:

```java
package com.foodhub.userservice.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodhub.userservice.dto.LoginRequest;
import com.foodhub.userservice.dto.RegisterRequest;
import com.foodhub.userservice.entity.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void register_thenLogin_thenGetProfile() throws Exception {
        var registerReq = new RegisterRequest(
            "integration@test.com", "pass123", "Integration User", "9999999999", Role.CUSTOMER
        );

        String registerResponse = mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(registerReq)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.email").value("integration@test.com"))
            .andReturn().getResponse().getContentAsString();

        String token = objectMapper.readTree(registerResponse).get("token").asText();

        mockMvc.perform(get("/api/users/me")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("integration@test.com"))
            .andExpect(jsonPath("$.name").value("Integration User"));

        var loginReq = new LoginRequest("integration@test.com", "pass123");

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginReq)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void register_withExistingEmail_returns400() throws Exception {
        var req = new RegisterRequest(
            "duplicate@test.com", "pass123", "User", null, Role.CUSTOMER
        );

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
            .andExpect(status().isBadRequest());
    }

    @Test
    void getProfile_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
            .andExpect(status().isUnauthorized());
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

```bash
cd services/user-service
mvn test -Dtest=AuthControllerTest -Dspring.profiles.active=test
```

Expected: FAIL — controllers don't exist.

- [ ] **Step 3: Create AuthController**

`services/user-service/src/main/java/com/foodhub/userservice/controller/AuthController.java`:

```java
package com.foodhub.userservice.controller;

import com.foodhub.userservice.dto.AuthResponse;
import com.foodhub.userservice.dto.LoginRequest;
import com.foodhub.userservice.dto.RegisterRequest;
import com.foodhub.userservice.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok(userService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(userService.login(request));
    }
}
```

- [ ] **Step 4: Create UserController**

`services/user-service/src/main/java/com/foodhub/userservice/controller/UserController.java`:

```java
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
```

- [ ] **Step 5: Create GlobalExceptionHandler**

`services/user-service/src/main/java/com/foodhub/userservice/exception/GlobalExceptionHandler.java`:

```java
package com.foodhub.userservice.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
            .body(Map.of("error", ex.getMessage()));
    }
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
cd services/user-service
mvn test -Dspring.profiles.active=test
```

Expected: All tests PASS (unit + integration).

- [ ] **Step 7: Add user-service to docker-compose.yml**

Append to `docker-compose.yml` services section:

```yaml
  user-service:
    build:
      context: ./services/user-service
      dockerfile: Dockerfile
    container_name: foodhub-user-service
    environment:
      DB_HOST: postgresql
      DB_PORT: 5432
      DB_USER: foodhub
      DB_PASSWORD: foodhub_pass
      JWT_SECRET: my-super-secret-key-that-is-at-least-256-bits-long-for-hs256
    ports:
      - "8081:8081"
    depends_on:
      postgresql:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8081/actuator/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network
```

Add actuator dependency to `pom.xml`:

```xml
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>
```

Add to `application.yml`:

```yaml
management:
  endpoints:
    web:
      exposure:
        include: health
```

- [ ] **Step 8: Verify full stack starts**

```bash
docker-compose up --build -d
curl http://localhost:8081/actuator/health
```

Expected: `{"status":"UP"}`

```bash
docker-compose down
```

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat(user-service): REST controllers, exception handling, Docker integration"
```

---
