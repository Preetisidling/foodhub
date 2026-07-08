# FoodHub Plan 5: API Gateway + Frontend

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Spring Cloud API Gateway (routing, CORS, JWT validation) and the React 18 frontend with Customer and Restaurant Owner panels.

**Architecture:** API Gateway is the single entry point — routes requests to backend services, validates JWT, and handles CORS. Frontend is a React SPA with role-based routing (Customer sees browse/order flows, Restaurant Owner sees dashboard/order management).

**Tech Stack:** Java 17, Spring Cloud Gateway 2023.0.x, React 18, React Router 6, Axios, Material UI 5, Vite

## Global Constraints

- Spring Cloud Gateway (reactive, Netty-based)
- Frontend on port 3000 (dev) / served via Nginx in Docker
- API Gateway on port 8080
- JWT validated at gateway level for protected routes
- CORS: allow localhost:3000 in dev

---

### Task 1: API Gateway

**Files:**
- Create: `services/api-gateway/pom.xml`
- Create: `services/api-gateway/src/main/java/com/foodhub/gateway/GatewayApplication.java`
- Create: `services/api-gateway/src/main/java/com/foodhub/gateway/config/CorsConfig.java`
- Create: `services/api-gateway/src/main/java/com/foodhub/gateway/filter/JwtAuthFilter.java`
- Create: `services/api-gateway/src/main/resources/application.yml`
- Create: `services/api-gateway/Dockerfile`
- Create: `services/api-gateway/.dockerignore`

**Interfaces:**
- Consumes: User Service (:8081), Restaurant Service (:8082), Order Service (:8083), Notification Service (:8084)
- Produces: Single entry point on port 8080 with routes:
  - `/api/auth/**` → user-service (no auth required)
  - `/api/users/**` → user-service (auth required)
  - `/api/restaurants/**` → restaurant-service (auth required for mutations)
  - `/api/orders/**` → order-service (auth required)
  - `/api/cart/**` → order-service (auth required)
  - `/api/notifications/**` → notification-service (auth required)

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
    <artifactId>api-gateway</artifactId>
    <version>1.0.0</version>
    <name>api-gateway</name>

    <properties>
        <java.version>17</java.version>
        <spring-cloud.version>2023.0.1</spring-cloud.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.cloud</groupId>
            <artifactId>spring-cloud-starter-gateway</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>0.12.5</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>0.12.5</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>0.12.5</version>
            <scope>runtime</scope>
        </dependency>
    </dependencies>

    <dependencyManagement>
        <dependencies>
            <dependency>
                <groupId>org.springframework.cloud</groupId>
                <artifactId>spring-cloud-dependencies</artifactId>
                <version>${spring-cloud.version}</version>
                <type>pom</type>
                <scope>import</scope>
            </dependency>
        </dependencies>
    </dependencyManagement>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

- [ ] **Step 2: Create application.yml with route definitions**

`services/api-gateway/src/main/resources/application.yml`:

```yaml
server:
  port: 8080

spring:
  application:
    name: api-gateway
  cloud:
    gateway:
      routes:
        - id: auth-service
          uri: http://${USER_SERVICE_HOST:localhost}:8081
          predicates:
            - Path=/api/auth/**

        - id: user-service
          uri: http://${USER_SERVICE_HOST:localhost}:8081
          predicates:
            - Path=/api/users/**

        - id: restaurant-service
          uri: http://${RESTAURANT_SERVICE_HOST:localhost}:8082
          predicates:
            - Path=/api/restaurants/**

        - id: order-service
          uri: http://${ORDER_SERVICE_HOST:localhost}:8083
          predicates:
            - Path=/api/orders/**

        - id: cart-service
          uri: http://${ORDER_SERVICE_HOST:localhost}:8083
          predicates:
            - Path=/api/cart/**

        - id: notification-service
          uri: http://${NOTIFICATION_SERVICE_HOST:localhost}:8084
          predicates:
            - Path=/api/notifications/**

app:
  jwt:
    secret: ${JWT_SECRET:my-super-secret-key-that-is-at-least-256-bits-long-for-hs256}

management:
  endpoints:
    web:
      exposure:
        include: health
```

- [ ] **Step 3: Create GatewayApplication**

```java
package com.foodhub.gateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class GatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(GatewayApplication.class, args);
    }
}
```

- [ ] **Step 4: Create JwtAuthFilter**

`services/api-gateway/src/main/java/com/foodhub/gateway/filter/JwtAuthFilter.java`:

```java
package com.foodhub.gateway.filter;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    private final SecretKey key;
    private static final List<String> PUBLIC_PATHS = List.of(
        "/api/auth/", "/actuator/", "/api/restaurants"
    );

    public JwtAuthFilter(@Value("${app.jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        String method = exchange.getRequest().getMethod().name();

        if (isPublicPath(path, method)) {
            return chain.filter(exchange);
        }

        String authHeader = exchange.getRequest().getHeaders().getFirst("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        try {
            String token = authHeader.substring(7);
            Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

            ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                .header("X-User-Id", claims.get("userId", String.class))
                .header("X-User-Email", claims.getSubject())
                .header("X-User-Role", claims.get("role", String.class))
                .build();

            return chain.filter(exchange.mutate().request(mutatedRequest).build());
        } catch (Exception e) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }
    }

    private boolean isPublicPath(String path, String method) {
        if (path.startsWith("/api/auth/") || path.startsWith("/actuator/")) {
            return true;
        }
        if (path.startsWith("/api/restaurants") && "GET".equals(method)) {
            return true;
        }
        return false;
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
```

- [ ] **Step 5: Create CorsConfig**

`services/api-gateway/src/main/java/com/foodhub/gateway/config/CorsConfig.java`:

```java
package com.foodhub.gateway.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class CorsConfig {

    @Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:3000", "http://localhost:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }
}
```

- [ ] **Step 6: Create Dockerfile**

`services/api-gateway/Dockerfile`:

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
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
```

`services/api-gateway/.dockerignore`:

```
target/
.idea/
*.iml
```

- [ ] **Step 7: Add to docker-compose.yml**

```yaml
  api-gateway:
    build:
      context: ./services/api-gateway
      dockerfile: Dockerfile
    container_name: foodhub-api-gateway
    environment:
      USER_SERVICE_HOST: user-service
      RESTAURANT_SERVICE_HOST: restaurant-service
      ORDER_SERVICE_HOST: order-service
      NOTIFICATION_SERVICE_HOST: notification-service
      JWT_SECRET: my-super-secret-key-that-is-at-least-256-bits-long-for-hs256
    ports:
      - "8080:8080"
    depends_on:
      user-service:
        condition: service_healthy
      restaurant-service:
        condition: service_healthy
      order-service:
        condition: service_healthy
      notification-service:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8080/actuator/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network
```

- [ ] **Step 8: Verify compilation**

```bash
cd services/api-gateway
mvn compile
```

Expected: BUILD SUCCESS

- [ ] **Step 9: Commit**

```bash
git add services/api-gateway/ docker-compose.yml
git commit -m "feat(api-gateway): Spring Cloud Gateway with JWT validation and route config"
```

---

### Task 2: Frontend — Project Setup + Auth Pages

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/vite.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/App.jsx`
- Create: `frontend/src/api/axios.js`
- Create: `frontend/src/context/AuthContext.jsx`
- Create: `frontend/src/pages/Login.jsx`
- Create: `frontend/src/pages/Register.jsx`
- Create: `frontend/src/components/ProtectedRoute.jsx`
- Create: `frontend/Dockerfile`
- Create: `frontend/.dockerignore`
- Create: `frontend/nginx.conf`

**Interfaces:**
- Consumes: API Gateway at `http://localhost:8080`
- Produces: React app with auth flow (register, login, JWT stored in localStorage, role-based redirect)

- [ ] **Step 1: Initialize React project with Vite**

```bash
cd /Users/preeti.sidling/Documents/repos/foodhub
npm create vite@latest frontend -- --template react
cd frontend
npm install
npm install react-router-dom@6 axios @mui/material @mui/icons-material @emotion/react @emotion/styled
```

- [ ] **Step 2: Create axios instance**

`frontend/src/api/axios.js`:

```javascript
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
```

- [ ] **Step 3: Create AuthContext**

`frontend/src/context/AuthContext.jsx`:

```javascript
import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(false);

  const login = async (email, password) => {
    const res = await api.post("/api/auth/login", { email, password });
    const data = res.data;
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const register = async (email, password, name, phone, role) => {
    const res = await api.post("/api/auth/register", {
      email, password, name, phone, role,
    });
    const data = res.data;
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data));
    setUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

- [ ] **Step 4: Create ProtectedRoute**

`frontend/src/components/ProtectedRoute.jsx`:

```javascript
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
```

- [ ] **Step 5: Create Login page**

`frontend/src/pages/Login.jsx`:

```javascript
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box, Button, TextField, Typography, Container, Alert, Paper,
} from "@mui/material";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await login(email, password);
      navigate(data.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  return (
    <Container maxWidth="sm">
      <Paper sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" gutterBottom>Login</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField fullWidth label="Email" type="email" margin="normal"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField fullWidth label="Password" type="password" margin="normal"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
          <Button type="submit" fullWidth variant="contained" sx={{ mt: 2 }}>
            Login
          </Button>
          <Typography sx={{ mt: 2 }}>
            Don't have an account? <Link to="/register">Register</Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
```

- [ ] **Step 6: Create Register page**

`frontend/src/pages/Register.jsx`:

```javascript
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Box, Button, TextField, Typography, Container, Alert, Paper,
  FormControl, InputLabel, Select, MenuItem,
} from "@mui/material";

export default function Register() {
  const [form, setForm] = useState({
    email: "", password: "", name: "", phone: "", role: "CUSTOMER",
  });
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const data = await register(form.email, form.password, form.name, form.phone, form.role);
      navigate(data.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    }
  };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <Container maxWidth="sm">
      <Paper sx={{ p: 4, mt: 8 }}>
        <Typography variant="h4" gutterBottom>Register</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField fullWidth label="Name" margin="normal"
            value={form.name} onChange={update("name")} required />
          <TextField fullWidth label="Email" type="email" margin="normal"
            value={form.email} onChange={update("email")} required />
          <TextField fullWidth label="Password" type="password" margin="normal"
            value={form.password} onChange={update("password")} required />
          <TextField fullWidth label="Phone" margin="normal"
            value={form.phone} onChange={update("phone")} />
          <FormControl fullWidth margin="normal">
            <InputLabel>Role</InputLabel>
            <Select value={form.role} onChange={update("role")} label="Role">
              <MenuItem value="CUSTOMER">Customer</MenuItem>
              <MenuItem value="RESTAURANT_OWNER">Restaurant Owner</MenuItem>
            </Select>
          </FormControl>
          <Button type="submit" fullWidth variant="contained" sx={{ mt: 2 }}>
            Register
          </Button>
          <Typography sx={{ mt: 2 }}>
            Already have an account? <Link to="/login">Login</Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
```

- [ ] **Step 7: Create App.jsx with routing**

`frontend/src/App.jsx`:

```javascript
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
```

- [ ] **Step 8: Create Dockerfile + nginx.conf**

`frontend/nginx.conf`:

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

`frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

`frontend/.dockerignore`:

```
node_modules/
dist/
.env.local
```

- [ ] **Step 9: Add frontend to docker-compose.yml**

```yaml
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: foodhub-frontend
    ports:
      - "3000:80"
    depends_on:
      api-gateway:
        condition: service_healthy
    networks:
      - foodhub-network
```

- [ ] **Step 10: Commit**

```bash
git add frontend/ services/api-gateway/ docker-compose.yml
git commit -m "feat: API Gateway and React frontend with auth flow"
```

---

### Task 3: Frontend — Customer Pages (Restaurants, Cart, Orders)

**Files:**
- Create: `frontend/src/pages/Restaurants.jsx`
- Create: `frontend/src/pages/RestaurantDetail.jsx`
- Create: `frontend/src/pages/Cart.jsx`
- Create: `frontend/src/pages/Orders.jsx`
- Create: `frontend/src/pages/OrderDetail.jsx`
- Create: `frontend/src/components/Navbar.jsx`
- Create: `frontend/src/context/CartContext.jsx`

**Interfaces:**
- Consumes: API Gateway endpoints for restaurants, cart, orders
- Produces: Full customer flow — browse → add to cart → place order → track status

- [ ] **Step 1: Create CartContext**

`frontend/src/context/CartContext.jsx`:

```javascript
import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], totalAmount: 0 });

  const fetchCart = async () => {
    try {
      const res = await api.get("/api/cart");
      setCart(res.data);
    } catch {
      setCart({ items: [], totalAmount: 0 });
    }
  };

  const addItem = async (item) => {
    const res = await api.post("/api/cart/items", { item });
    setCart(res.data);
  };

  const removeItem = async (itemId) => {
    const res = await api.delete(`/api/cart/items/${itemId}`);
    setCart(res.data);
  };

  const clearCart = async () => {
    await api.delete("/api/cart");
    setCart({ items: [], totalAmount: 0 });
  };

  return (
    <CartContext.Provider value={{ cart, fetchCart, addItem, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
```

- [ ] **Step 2: Create Navbar**

`frontend/src/components/Navbar.jsx`:

```javascript
import { AppBar, Toolbar, Typography, Button, Badge, IconButton, Box } from "@mui/material";
import { ShoppingCart, Notifications } from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <AppBar position="sticky">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1, cursor: "pointer" }}
          onClick={() => navigate(user?.role === "RESTAURANT_OWNER" ? "/dashboard" : "/restaurants")}>
          FoodHub
        </Typography>
        {user && (
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {user.role === "CUSTOMER" && (
              <>
                <Button color="inherit" onClick={() => navigate("/orders")}>Orders</Button>
                <IconButton color="inherit" onClick={() => navigate("/cart")}>
                  <Badge badgeContent={cart.items.length} color="error">
                    <ShoppingCart />
                  </Badge>
                </IconButton>
              </>
            )}
            <Typography variant="body2">{user.name}</Typography>
            <Button color="inherit" onClick={handleLogout}>Logout</Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
```

- [ ] **Step 3: Create Restaurants list page**

`frontend/src/pages/Restaurants.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Grid, Card, CardContent, CardMedia, Typography,
  TextField, FormControl, InputLabel, Select, MenuItem, Box, Rating,
} from "@mui/material";

export default function Restaurants() {
  const [restaurants, setRestaurants] = useState([]);
  const [cuisine, setCuisine] = useState("");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    fetchRestaurants();
  }, [cuisine]);

  const fetchRestaurants = async () => {
    const params = {};
    if (cuisine) params.cuisine = cuisine;
    const res = await api.get("/api/restaurants", { params });
    setRestaurants(res.data);
  };

  const filtered = restaurants.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Restaurants</Typography>
      <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
        <TextField label="Search" value={search}
          onChange={(e) => setSearch(e.target.value)} sx={{ flexGrow: 1 }} />
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Cuisine</InputLabel>
          <Select value={cuisine} onChange={(e) => setCuisine(e.target.value)} label="Cuisine">
            <MenuItem value="">All</MenuItem>
            <MenuItem value="italian">Italian</MenuItem>
            <MenuItem value="chinese">Chinese</MenuItem>
            <MenuItem value="indian">Indian</MenuItem>
            <MenuItem value="mexican">Mexican</MenuItem>
            <MenuItem value="japanese">Japanese</MenuItem>
            <MenuItem value="thai">Thai</MenuItem>
            <MenuItem value="american">American</MenuItem>
          </Select>
        </FormControl>
      </Box>
      <Grid container spacing={3}>
        {filtered.map((r) => (
          <Grid item xs={12} sm={6} md={4} key={r.id}>
            <Card sx={{ cursor: "pointer" }} onClick={() => navigate(`/restaurants/${r.id}`)}>
              <CardContent>
                <Typography variant="h6">{r.name}</Typography>
                <Typography color="text.secondary">{r.cuisine} | {r.city}</Typography>
                <Rating value={r.rating} precision={0.5} readOnly size="small" />
                <Typography variant="body2">{r.description}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
```

- [ ] **Step 4: Create RestaurantDetail page**

`frontend/src/pages/RestaurantDetail.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useCart } from "../context/CartContext";
import {
  Container, Typography, Box, Card, CardContent, Button,
  Chip, Divider, Snackbar, Alert,
} from "@mui/material";

export default function RestaurantDetail() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [snackbar, setSnackbar] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    api.get(`/api/restaurants/${id}`).then((res) => setRestaurant(res.data));
  }, [id]);

  const handleAddToCart = async (item) => {
    await addItem({
      itemId: item.id,
      itemName: item.name,
      price: item.price,
      quantity: 1,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
    });
    setSnackbar(true);
  };

  if (!restaurant) return <Typography>Loading...</Typography>;

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4">{restaurant.name}</Typography>
      <Typography color="text.secondary" gutterBottom>
        {restaurant.cuisine} | {restaurant.city} | {restaurant.opening_hours}
      </Typography>
      <Typography gutterBottom>{restaurant.description}</Typography>
      <Divider sx={{ my: 2 }} />

      {restaurant.menu.map((category) => (
        <Box key={category.name} sx={{ mb: 3 }}>
          <Typography variant="h5" gutterBottom>{category.name}</Typography>
          {category.items.map((item) => (
            <Card key={item.id} sx={{ mb: 1 }}>
              <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                  <Typography variant="h6">{item.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                  <Typography variant="h6" color="primary">${item.price.toFixed(2)}</Typography>
                </Box>
                <Button variant="contained" onClick={() => handleAddToCart(item)}
                  disabled={!item.available}>
                  {item.available ? "Add to Cart" : "Unavailable"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </Box>
      ))}

      <Snackbar open={snackbar} autoHideDuration={2000} onClose={() => setSnackbar(false)}>
        <Alert severity="success">Added to cart!</Alert>
      </Snackbar>
    </Container>
  );
}
```

- [ ] **Step 5: Create Cart page**

`frontend/src/pages/Cart.jsx`:

```javascript
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Button, Box,
  IconButton, Divider,
} from "@mui/material";
import { Delete } from "@mui/icons-material";

export default function Cart() {
  const { cart, fetchCart, removeItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    fetchCart();
  }, []);

  const handlePlaceOrder = async () => {
    await api.post("/api/orders");
    await fetchCart();
    navigate("/orders");
  };

  if (cart.items.length === 0) {
    return (
      <Container sx={{ mt: 3, textAlign: "center" }}>
        <Typography variant="h5">Your cart is empty</Typography>
        <Button variant="contained" sx={{ mt: 2 }} onClick={() => navigate("/restaurants")}>
          Browse Restaurants
        </Button>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Your Cart</Typography>
      {cart.items.map((item) => (
        <Card key={item.itemId} sx={{ mb: 1 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Box>
              <Typography variant="h6">{item.itemName}</Typography>
              <Typography color="text.secondary">
                {item.restaurantName} | Qty: {item.quantity}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="h6">${(item.price * item.quantity).toFixed(2)}</Typography>
              <IconButton onClick={() => removeItem(item.itemId)} color="error">
                <Delete />
              </IconButton>
            </Box>
          </CardContent>
        </Card>
      ))}
      <Divider sx={{ my: 2 }} />
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Typography variant="h5">Total: ${cart.totalAmount.toFixed(2)}</Typography>
        <Button variant="contained" size="large" onClick={handlePlaceOrder}>
          Place Order
        </Button>
      </Box>
    </Container>
  );
}
```

- [ ] **Step 6: Create Orders and OrderDetail pages**

`frontend/src/pages/Orders.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Chip, Box,
} from "@mui/material";

const statusColors = {
  PLACED: "info", CONFIRMED: "primary", PREPARING: "warning",
  OUT_FOR_DELIVERY: "secondary", DELIVERED: "success", CANCELLED: "error",
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/api/orders").then((res) => setOrders(res.data));
  }, []);

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Your Orders</Typography>
      {orders.length === 0 && <Typography>No orders yet.</Typography>}
      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2, cursor: "pointer" }}
          onClick={() => navigate(`/orders/${order.id}`)}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
            <Box>
              <Typography variant="h6">{order.restaurantName}</Typography>
              <Typography color="text.secondary">
                {new Date(order.createdAt).toLocaleDateString()} | {order.items.length} items
              </Typography>
            </Box>
            <Box sx={{ textAlign: "right" }}>
              <Chip label={order.status} color={statusColors[order.status] || "default"} />
              <Typography variant="h6">${order.totalAmount.toFixed(2)}</Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Container>
  );
}
```

`frontend/src/pages/OrderDetail.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Chip, Card, CardContent, Stepper, Step, StepLabel, Box,
} from "@mui/material";

const STEPS = ["PLACED", "CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/api/orders/${id}`).then((res) => setOrder(res.data));
    const interval = setInterval(() => {
      api.get(`/api/orders/${id}`).then((res) => setOrder(res.data));
    }, 5000);
    return () => clearInterval(interval);
  }, [id]);

  if (!order) return <Typography>Loading...</Typography>;

  const activeStep = STEPS.indexOf(order.status);

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Order #{order.id.slice(0, 8)}</Typography>
      <Typography variant="h6">{order.restaurantName}</Typography>

      <Stepper activeStep={activeStep} sx={{ my: 3 }}>
        {STEPS.map((step) => (
          <Step key={step}>
            <StepLabel>{step.replace(/_/g, " ")}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Typography variant="h6" gutterBottom>Items</Typography>
      {order.items.map((item, i) => (
        <Card key={i} sx={{ mb: 1 }}>
          <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography>{item.itemName} x{item.quantity}</Typography>
            <Typography>${(item.price * item.quantity).toFixed(2)}</Typography>
          </CardContent>
        </Card>
      ))}
      <Box sx={{ mt: 2 }}>
        <Typography variant="h5">Total: ${order.totalAmount.toFixed(2)}</Typography>
      </Box>
    </Container>
  );
}
```

- [ ] **Step 7: Update App.jsx with all routes**

`frontend/src/App.jsx`:

```javascript
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Restaurants from "./pages/Restaurants";
import RestaurantDetail from "./pages/RestaurantDetail";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Navbar />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/restaurants" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Restaurants /></ProtectedRoute>
            } />
            <Route path="/restaurants/:id" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><RestaurantDetail /></ProtectedRoute>
            } />
            <Route path="/cart" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Cart /></ProtectedRoute>
            } />
            <Route path="/orders" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><Orders /></ProtectedRoute>
            } />
            <Route path="/orders/:id" element={
              <ProtectedRoute allowedRoles={["CUSTOMER"]}><OrderDetail /></ProtectedRoute>
            } />
            <Route path="/" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
```

- [ ] **Step 8: Commit**

```bash
git add frontend/
git commit -m "feat(frontend): customer pages - restaurants, cart, orders with real-time tracking"
```

---

### Task 4: Frontend — Restaurant Owner Dashboard

**Files:**
- Create: `frontend/src/pages/Dashboard.jsx`
- Create: `frontend/src/pages/ManageMenu.jsx`
- Create: `frontend/src/pages/ManageOrders.jsx`

**Interfaces:**
- Consumes: Restaurant and Order API endpoints
- Produces: Restaurant owner panel — manage menu, view/update incoming orders

- [ ] **Step 1: Create Dashboard page**

`frontend/src/pages/Dashboard.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Grid, Card, CardContent, Button, Box,
} from "@mui/material";

export default function Dashboard() {
  const [restaurants, setRestaurants] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/api/restaurants").then((res) => setRestaurants(res.data));
  }, []);

  return (
    <Container sx={{ mt: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 3 }}>
        <Typography variant="h4">My Restaurants</Typography>
        <Button variant="contained" onClick={() => navigate("/manage-menu/new")}>
          Add Restaurant
        </Button>
      </Box>
      <Grid container spacing={3}>
        {restaurants.map((r) => (
          <Grid item xs={12} sm={6} key={r.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{r.name}</Typography>
                <Typography color="text.secondary">{r.cuisine} | {r.city}</Typography>
                <Box sx={{ mt: 2, display: "flex", gap: 1 }}>
                  <Button size="small" variant="outlined"
                    onClick={() => navigate(`/manage-menu/${r.id}`)}>Manage Menu</Button>
                  <Button size="small" variant="outlined"
                    onClick={() => navigate(`/manage-orders/${r.id}`)}>View Orders</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
```

- [ ] **Step 2: Create ManageOrders page**

`frontend/src/pages/ManageOrders.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, Card, CardContent, Button, Chip, Box, Select, MenuItem,
} from "@mui/material";

const STATUSES = ["CONFIRMED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export default function ManageOrders() {
  const { restaurantId } = useParams();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = () => {
    api.get("/api/orders").then((res) => {
      setOrders(res.data.filter((o) => o.restaurantId === restaurantId));
    });
  };

  const updateStatus = async (orderId, status) => {
    await api.patch(`/api/orders/${orderId}/status`, { status });
    fetchOrders();
  };

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>Incoming Orders</Typography>
      {orders.length === 0 && <Typography>No orders yet.</Typography>}
      {orders.map((order) => (
        <Card key={order.id} sx={{ mb: 2 }}>
          <CardContent>
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Box>
                <Typography variant="h6">Order #{order.id.slice(0, 8)}</Typography>
                <Typography color="text.secondary">
                  {order.items.map((i) => `${i.itemName} x${i.quantity}`).join(", ")}
                </Typography>
                <Typography variant="h6">${order.totalAmount.toFixed(2)}</Typography>
              </Box>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "end" }}>
                <Chip label={order.status} color="primary" />
                {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                  <Select size="small" value="" displayEmpty
                    onChange={(e) => updateStatus(order.id, e.target.value)}>
                    <MenuItem value="" disabled>Update Status</MenuItem>
                    {STATUSES.filter((s) => STATUSES.indexOf(s) > STATUSES.indexOf(order.status) - 1)
                      .map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </Select>
                )}
              </Box>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Container>
  );
}
```

- [ ] **Step 3: Create ManageMenu page**

`frontend/src/pages/ManageMenu.jsx`:

```javascript
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import {
  Container, Typography, TextField, Button, Box, Card, CardContent,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
} from "@mui/material";
import { Delete, Add } from "@mui/icons-material";

export default function ManageMenu() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState(null);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [itemDialog, setItemDialog] = useState({ open: false, category: "" });
  const [newCategory, setNewCategory] = useState("");
  const [newItem, setNewItem] = useState({ name: "", description: "", price: "" });

  useEffect(() => {
    if (id !== "new") {
      api.get(`/api/restaurants/${id}`).then((res) => setRestaurant(res.data));
    }
  }, [id]);

  const addCategory = async () => {
    await api.post(`/api/restaurants/${id}/menu/categories`, { name: newCategory });
    const res = await api.get(`/api/restaurants/${id}`);
    setRestaurant(res.data);
    setCategoryDialog(false);
    setNewCategory("");
  };

  const addItem = async () => {
    await api.post(`/api/restaurants/${id}/menu/categories/${itemDialog.category}/items`, {
      name: newItem.name, description: newItem.description, price: parseFloat(newItem.price),
    });
    const res = await api.get(`/api/restaurants/${id}`);
    setRestaurant(res.data);
    setItemDialog({ open: false, category: "" });
    setNewItem({ name: "", description: "", price: "" });
  };

  if (!restaurant && id !== "new") return <Typography>Loading...</Typography>;

  return (
    <Container sx={{ mt: 3 }}>
      <Typography variant="h4" gutterBottom>
        {restaurant ? `Manage Menu - ${restaurant.name}` : "Add Restaurant"}
      </Typography>

      {restaurant && (
        <>
          <Button variant="contained" startIcon={<Add />} onClick={() => setCategoryDialog(true)}
            sx={{ mb: 2 }}>
            Add Category
          </Button>

          {restaurant.menu.map((category) => (
            <Box key={category.name} sx={{ mb: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                <Typography variant="h5">{category.name}</Typography>
                <IconButton size="small"
                  onClick={() => setItemDialog({ open: true, category: category.name })}>
                  <Add />
                </IconButton>
              </Box>
              {category.items.map((item) => (
                <Card key={item.id} sx={{ mb: 1 }}>
                  <CardContent sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Box>
                      <Typography>{item.name} - ${item.price}</Typography>
                      <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Box>
          ))}
        </>
      )}

      <Dialog open={categoryDialog} onClose={() => setCategoryDialog(false)}>
        <DialogTitle>Add Category</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Category Name" value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCategoryDialog(false)}>Cancel</Button>
          <Button onClick={addCategory} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={itemDialog.open} onClose={() => setItemDialog({ open: false, category: "" })}>
        <DialogTitle>Add Item to {itemDialog.category}</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Name" value={newItem.name}
            onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Description" value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })} sx={{ mt: 1 }} />
          <TextField fullWidth label="Price" type="number" value={newItem.price}
            onChange={(e) => setNewItem({ ...newItem, price: e.target.value })} sx={{ mt: 1 }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setItemDialog({ open: false, category: "" })}>Cancel</Button>
          <Button onClick={addItem} variant="contained">Add</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
```

- [ ] **Step 4: Add owner routes to App.jsx**

Add to routes in `App.jsx`:

```javascript
import Dashboard from "./pages/Dashboard";
import ManageMenu from "./pages/ManageMenu";
import ManageOrders from "./pages/ManageOrders";

// Inside Routes:
<Route path="/dashboard" element={
  <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><Dashboard /></ProtectedRoute>
} />
<Route path="/manage-menu/:id" element={
  <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><ManageMenu /></ProtectedRoute>
} />
<Route path="/manage-orders/:restaurantId" element={
  <ProtectedRoute allowedRoles={["RESTAURANT_OWNER"]}><ManageOrders /></ProtectedRoute>
} />
```

- [ ] **Step 5: Commit**

```bash
git add frontend/
git commit -m "feat(frontend): restaurant owner dashboard, menu management, order management"
```

---
