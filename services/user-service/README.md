# User Service

Handles user registration, authentication, and profile management for the FoodHub platform.

## What It Does

- **Registration & Login** — Users register with email/password, receive a JWT token on login
- **JWT Authentication** — Stateless auth via HS256 tokens (24-hour expiry)
- **Role-Based Access** — Supports CUSTOMER, RESTAURANT_OWNER, and ADMIN roles
- **Address Management** — Users can add/update/delete delivery addresses linked to their profile

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Language | Java 17 |
| Framework | Spring Boot 3.2 |
| Database | PostgreSQL 15 (database: `userdb`) |
| Auth | Spring Security + JWT (jjwt) |
| ORM | Spring Data JPA / Hibernate |

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login, returns JWT token |

### User Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/me` | Get current user profile |
| GET | `/api/users/me/addresses` | List user's addresses |
| POST | `/api/users/me/addresses` | Add a delivery address |
| DELETE | `/api/users/me/addresses/{id}` | Remove an address |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/actuator/health` | Health check |

## Project Structure

```
src/main/java/com/foodhub/userservice/
├── controller/
│   ├── AuthController.java        # Registration & login endpoints
│   └── UserController.java        # Profile & address endpoints
├── dto/                           # Request/response objects
├── entity/
│   ├── User.java                  # User JPA entity
│   ├── Address.java               # Address JPA entity
│   └── Role.java                  # CUSTOMER, RESTAURANT_OWNER, ADMIN
├── exception/
│   └── GlobalExceptionHandler.java
├── repository/                    # Spring Data JPA interfaces
├── security/
│   ├── JwtService.java            # Token generation & validation
│   ├── JwtAuthFilter.java         # Request filter for JWT
│   └── SecurityConfig.java        # Spring Security configuration
├── service/
│   └── UserService.java           # Business logic
└── UserServiceApplication.java
```

## Configuration

All config via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_HOST` | localhost | PostgreSQL host |
| `DB_PORT` | 5432 | PostgreSQL port |
| `DB_USER` | foodhub | Database username |
| `DB_PASSWORD` | foodhub_pass | Database password |
| `JWT_SECRET` | (dev key) | HS256 signing key (min 256-bit) |

## Running

```bash
# Via Docker Compose (from project root)
docker compose up user-service

# Runs on port 8081
```

## Tests

```bash
cd services/user-service
mvn test -Dspring.profiles.active=test
```

Tests use H2 in-memory database (no external dependencies needed).
