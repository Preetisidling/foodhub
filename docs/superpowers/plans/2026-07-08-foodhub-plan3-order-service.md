# FoodHub Plan 3: Order Service + Kafka

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Order Service — Spring Boot app with PostgreSQL for order persistence, Redis for cart management, and Kafka producer for order lifecycle events.

**Architecture:** Cart stored in Redis (fast ephemeral read/write). Orders persisted in PostgreSQL. On each order state transition, an event is published to the `order-events` Kafka topic. Consumers (Notification Service, Restaurant Service) pick up events independently.

**Tech Stack:** Java 17, Spring Boot 3.2, Spring Data JPA, Spring Data Redis, Spring Kafka, PostgreSQL 15, Redis 7

## Global Constraints

- Java 17, Spring Boot 3.2.x
- PostgreSQL 15 (database: `orderdb`)
- Redis 7 for cart storage
- Kafka topic: `order-events`
- Event types: ORDER_PLACED, ORDER_CONFIRMED, ORDER_PREPARING, ORDER_OUT_FOR_DELIVERY, ORDER_DELIVERED, ORDER_CANCELLED
- Cart TTL: 24 hours in Redis
- All config via environment variables

---

### Task 1: Order Service — Project Setup + Cart (Redis)

**Files:**
- Create: `services/order-service/pom.xml`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/OrderServiceApplication.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/CartItem.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/CartRequest.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/CartResponse.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/service/CartService.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/controller/CartController.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/config/RedisConfig.java`
- Create: `services/order-service/src/main/resources/application.yml`
- Create: `services/order-service/src/test/java/com/foodhub/orderservice/service/CartServiceTest.java`
- Create: `services/order-service/src/test/resources/application-test.yml`
- Create: `services/order-service/Dockerfile`
- Create: `services/order-service/.dockerignore`

**Interfaces:**
- Consumes: Redis on `foodhub-network:6379`
- Produces:
  - `CartService.addItem(String userId, CartItem item): CartResponse`
  - `CartService.getCart(String userId): CartResponse`
  - `CartService.removeItem(String userId, String itemId): CartResponse`
  - `CartService.clearCart(String userId): void`
  - `POST /api/cart/items` — add item to cart
  - `GET /api/cart` — get current cart
  - `DELETE /api/cart/items/{itemId}` — remove item
  - `DELETE /api/cart` — clear cart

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
    <artifactId>order-service</artifactId>
    <version>1.0.0</version>
    <name>order-service</name>

    <properties>
        <java.version>17</java.version>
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
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.kafka</groupId>
            <artifactId>spring-kafka</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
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
            <groupId>com.h2database</groupId>
            <artifactId>h2</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>it.ozimov</groupId>
            <artifactId>embedded-redis</artifactId>
            <version>0.7.3</version>
            <scope>test</scope>
            <exclusions>
                <exclusion>
                    <groupId>org.slf4j</groupId>
                    <artifactId>slf4j-simple</artifactId>
                </exclusion>
            </exclusions>
        </dependency>
        <dependency>
            <groupId>org.springframework.kafka</groupId>
            <artifactId>spring-kafka-test</artifactId>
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

- [ ] **Step 2: Create application.yml**

`services/order-service/src/main/resources/application.yml`:

```yaml
server:
  port: 8083

spring:
  application:
    name: order-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:${DB_PORT:5432}/orderdb
    username: ${DB_USER:foodhub}
    password: ${DB_PASSWORD:foodhub_pass}
  jpa:
    hibernate:
      ddl-auto: update
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
  data:
    redis:
      host: ${REDIS_HOST:localhost}
      port: ${REDIS_PORT:6379}
  kafka:
    bootstrap-servers: ${KAFKA_BOOTSTRAP_SERVERS:localhost:9094}
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer

management:
  endpoints:
    web:
      exposure:
        include: health
```

- [ ] **Step 3: Create CartItem, CartRequest, CartResponse DTOs**

`services/order-service/src/main/java/com/foodhub/orderservice/dto/CartItem.java`:

```java
package com.foodhub.orderservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.io.Serializable;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class CartItem implements Serializable {
    @NotBlank private String itemId;
    @NotBlank private String itemName;
    @Positive private double price;
    @Positive private int quantity;
    @NotBlank private String restaurantId;
    @NotBlank private String restaurantName;
}
```

`services/order-service/src/main/java/com/foodhub/orderservice/dto/CartRequest.java`:

```java
package com.foodhub.orderservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record CartRequest(@Valid @NotNull CartItem item) {}
```

`services/order-service/src/main/java/com/foodhub/orderservice/dto/CartResponse.java`:

```java
package com.foodhub.orderservice.dto;

import java.util.List;

public record CartResponse(
    String userId,
    List<CartItem> items,
    double totalAmount
) {}
```

- [ ] **Step 4: Create RedisConfig**

`services/order-service/src/main/java/com/foodhub/orderservice/config/RedisConfig.java`:

```java
package com.foodhub.orderservice.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.StringRedisSerializer;

@Configuration
public class RedisConfig {

    @Bean
    public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(new StringRedisSerializer());
        template.setValueSerializer(new GenericJackson2JsonRedisSerializer());
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setHashValueSerializer(new GenericJackson2JsonRedisSerializer());
        return template;
    }
}
```

- [ ] **Step 5: Write failing CartService test**

`services/order-service/src/test/resources/application-test.yml`:

```yaml
spring:
  datasource:
    url: jdbc:h2:mem:testdb
    driver-class-name: org.h2.Driver
  jpa:
    hibernate:
      ddl-auto: create-drop
    database-platform: org.hibernate.dialect.H2Dialect
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      key-serializer: org.apache.kafka.common.serialization.StringSerializer
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
```

`services/order-service/src/test/java/com/foodhub/orderservice/service/CartServiceTest.java`:

```java
package com.foodhub.orderservice.service;

import com.foodhub.orderservice.dto.CartItem;
import com.foodhub.orderservice.dto.CartResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.HashOperations;
import org.springframework.data.redis.core.RedisTemplate;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CartServiceTest {

    @Mock
    private RedisTemplate<String, Object> redisTemplate;

    @Mock
    private HashOperations<String, String, CartItem> hashOps;

    private CartService cartService;

    @BeforeEach
    void setUp() {
        when(redisTemplate.opsForHash()).thenReturn((HashOperations) hashOps);
        cartService = new CartService(redisTemplate);
    }

    @Test
    void addItem_addsToRedisHash() {
        CartItem item = CartItem.builder()
            .itemId("item-1").itemName("Pizza").price(12.99)
            .quantity(2).restaurantId("rest-1").restaurantName("Pizza Place")
            .build();

        Map<String, CartItem> existing = new HashMap<>();
        when(hashOps.entries("cart:user-1")).thenReturn((Map) existing);

        CartResponse response = cartService.addItem("user-1", item);

        verify(hashOps).put("cart:user-1", "item-1", item);
        assertThat(response.userId()).isEqualTo("user-1");
    }

    @Test
    void getCart_returnsItemsFromRedis() {
        CartItem item = CartItem.builder()
            .itemId("item-1").itemName("Pizza").price(10.0)
            .quantity(1).restaurantId("rest-1").restaurantName("Pizza Place")
            .build();

        Map<String, CartItem> items = Map.of("item-1", item);
        when(hashOps.entries("cart:user-1")).thenReturn((Map) items);

        CartResponse response = cartService.getCart("user-1");

        assertThat(response.items()).hasSize(1);
        assertThat(response.totalAmount()).isEqualTo(10.0);
    }

    @Test
    void clearCart_deletesRedisKey() {
        cartService.clearCart("user-1");
        verify(redisTemplate).delete("cart:user-1");
    }
}
```

- [ ] **Step 6: Implement CartService**

`services/order-service/src/main/java/com/foodhub/orderservice/service/CartService.java`:

```java
package com.foodhub.orderservice.service;

import com.foodhub.orderservice.dto.CartItem;
import com.foodhub.orderservice.dto.CartResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class CartService {

    private final RedisTemplate<String, Object> redisTemplate;
    private static final String CART_PREFIX = "cart:";
    private static final long CART_TTL_HOURS = 24;

    public CartResponse addItem(String userId, CartItem item) {
        String key = CART_PREFIX + userId;
        redisTemplate.opsForHash().put(key, item.getItemId(), item);
        redisTemplate.expire(key, CART_TTL_HOURS, TimeUnit.HOURS);
        return getCart(userId);
    }

    public CartResponse getCart(String userId) {
        String key = CART_PREFIX + userId;
        Map<Object, Object> entries = redisTemplate.opsForHash().entries(key);
        List<CartItem> items = new ArrayList<>();
        double total = 0;

        for (Object value : entries.values()) {
            CartItem item = (CartItem) value;
            items.add(item);
            total += item.getPrice() * item.getQuantity();
        }

        return new CartResponse(userId, items, total);
    }

    public CartResponse removeItem(String userId, String itemId) {
        String key = CART_PREFIX + userId;
        redisTemplate.opsForHash().delete(key, itemId);
        return getCart(userId);
    }

    public void clearCart(String userId) {
        redisTemplate.delete(CART_PREFIX + userId);
    }
}
```

- [ ] **Step 7: Create CartController**

`services/order-service/src/main/java/com/foodhub/orderservice/controller/CartController.java`:

```java
package com.foodhub.orderservice.controller;

import com.foodhub.orderservice.dto.CartRequest;
import com.foodhub.orderservice.dto.CartResponse;
import com.foodhub.orderservice.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @PostMapping("/items")
    public ResponseEntity<CartResponse> addItem(
            @RequestHeader("X-User-Id") String userId,
            @Valid @RequestBody CartRequest request) {
        return ResponseEntity.ok(cartService.addItem(userId, request.item()));
    }

    @GetMapping
    public ResponseEntity<CartResponse> getCart(@RequestHeader("X-User-Id") String userId) {
        return ResponseEntity.ok(cartService.getCart(userId));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<CartResponse> removeItem(
            @RequestHeader("X-User-Id") String userId,
            @PathVariable String itemId) {
        return ResponseEntity.ok(cartService.removeItem(userId, itemId));
    }

    @DeleteMapping
    public ResponseEntity<Void> clearCart(@RequestHeader("X-User-Id") String userId) {
        cartService.clearCart(userId);
        return ResponseEntity.noContent().build();
    }
}
```

- [ ] **Step 8: Create application entry point, Dockerfile**

`services/order-service/src/main/java/com/foodhub/orderservice/OrderServiceApplication.java`:

```java
package com.foodhub.orderservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class OrderServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }
}
```

`services/order-service/Dockerfile`:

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
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "app.jar"]
```

`services/order-service/.dockerignore`:

```
target/
.idea/
*.iml
```

- [ ] **Step 9: Run tests**

```bash
cd services/order-service
mvn test -Dtest=CartServiceTest -Dspring.profiles.active=test
```

Expected: All 3 tests PASS.

- [ ] **Step 10: Commit**

```bash
git add services/order-service/
git commit -m "feat(order-service): project setup with Redis cart management"
```

---

### Task 2: Order Service — Order Entity + Kafka Producer

**Files:**
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/entity/Order.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/entity/OrderItem.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/entity/OrderStatus.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/repository/OrderRepository.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderEvent.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderResponse.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderStatusUpdate.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/service/OrderEventProducer.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/service/OrderService.java`
- Create: `services/order-service/src/main/java/com/foodhub/orderservice/controller/OrderController.java`
- Create: `services/order-service/src/test/java/com/foodhub/orderservice/service/OrderServiceTest.java`

**Interfaces:**
- Consumes: `CartService.getCart()`, `CartService.clearCart()`, Redis, PostgreSQL, Kafka
- Produces:
  - `OrderService.placeOrder(String userId, String deliveryAddressId): OrderResponse`
  - `OrderService.updateStatus(UUID orderId, OrderStatus newStatus): OrderResponse`
  - `OrderService.getOrder(UUID orderId): OrderResponse`
  - `OrderService.getUserOrders(String userId): List<OrderResponse>`
  - `OrderEventProducer.publish(OrderEvent event): void`
  - `POST /api/orders` — place order from cart
  - `PATCH /api/orders/{id}/status` — update order status
  - `GET /api/orders/{id}` — get order details
  - `GET /api/orders` — get user's orders

- [ ] **Step 1: Create OrderStatus enum**

```java
package com.foodhub.orderservice.entity;

public enum OrderStatus {
    PLACED,
    CONFIRMED,
    PREPARING,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED
}
```

- [ ] **Step 2: Create Order and OrderItem entities**

`services/order-service/src/main/java/com/foodhub/orderservice/entity/OrderItem.java`:

```java
package com.foodhub.orderservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "order_items")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String itemId;

    @Column(nullable = false)
    private String itemName;

    @Column(nullable = false)
    private double price;

    @Column(nullable = false)
    private int quantity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;
}
```

`services/order-service/src/main/java/com/foodhub/orderservice/entity/Order.java`:

```java
package com.foodhub.orderservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String userId;

    @Column(nullable = false)
    private String restaurantId;

    @Column(nullable = false)
    private String restaurantName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Column(nullable = false)
    private double totalAmount;

    private String deliveryAddressId;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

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

- [ ] **Step 3: Create OrderRepository**

```java
package com.foodhub.orderservice.repository;

import com.foodhub.orderservice.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByUserIdOrderByCreatedAtDesc(String userId);
}
```

- [ ] **Step 4: Create OrderEvent DTO and OrderEventProducer**

`services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderEvent.java`:

```java
package com.foodhub.orderservice.dto;

import com.foodhub.orderservice.entity.OrderStatus;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data @Builder
public class OrderEvent {
    private UUID eventId;
    private String eventType;
    private UUID orderId;
    private String userId;
    private String restaurantId;
    private List<OrderItemDTO> items;
    private double totalAmount;
    private OrderStatus status;
    private LocalDateTime timestamp;

    @Data @Builder
    public static class OrderItemDTO {
        private String itemId;
        private String itemName;
        private int quantity;
        private double price;
    }
}
```

`services/order-service/src/main/java/com/foodhub/orderservice/service/OrderEventProducer.java`:

```java
package com.foodhub.orderservice.service;

import com.foodhub.orderservice.dto.OrderEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderEventProducer {

    private final KafkaTemplate<String, OrderEvent> kafkaTemplate;
    private static final String TOPIC = "order-events";

    public void publish(OrderEvent event) {
        kafkaTemplate.send(TOPIC, event.getOrderId().toString(), event);
        log.info("Published event: {} for order: {}", event.getEventType(), event.getOrderId());
    }
}
```

- [ ] **Step 5: Create OrderResponse and OrderStatusUpdate DTOs**

`services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderResponse.java`:

```java
package com.foodhub.orderservice.dto;

import com.foodhub.orderservice.entity.OrderStatus;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record OrderResponse(
    UUID id,
    String userId,
    String restaurantId,
    String restaurantName,
    OrderStatus status,
    double totalAmount,
    String deliveryAddressId,
    List<OrderEvent.OrderItemDTO> items,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}
```

`services/order-service/src/main/java/com/foodhub/orderservice/dto/OrderStatusUpdate.java`:

```java
package com.foodhub.orderservice.dto;

import com.foodhub.orderservice.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdate(@NotNull OrderStatus status) {}
```

- [ ] **Step 6: Write failing OrderService test**

`services/order-service/src/test/java/com/foodhub/orderservice/service/OrderServiceTest.java`:

```java
package com.foodhub.orderservice.service;

import com.foodhub.orderservice.dto.CartItem;
import com.foodhub.orderservice.dto.CartResponse;
import com.foodhub.orderservice.dto.OrderResponse;
import com.foodhub.orderservice.entity.Order;
import com.foodhub.orderservice.entity.OrderStatus;
import com.foodhub.orderservice.repository.OrderRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock private OrderRepository orderRepository;
    @Mock private CartService cartService;
    @Mock private OrderEventProducer eventProducer;

    @InjectMocks private OrderService orderService;

    @Test
    void placeOrder_withNonEmptyCart_createsOrderAndPublishesEvent() {
        String userId = "user-1";
        CartItem item = CartItem.builder()
            .itemId("item-1").itemName("Pizza").price(12.0)
            .quantity(2).restaurantId("rest-1").restaurantName("Pizza Place")
            .build();
        CartResponse cart = new CartResponse(userId, List.of(item), 24.0);

        when(cartService.getCart(userId)).thenReturn(cart);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(UUID.randomUUID());
            return o;
        });

        OrderResponse response = orderService.placeOrder(userId, "addr-1");

        assertThat(response.status()).isEqualTo(OrderStatus.PLACED);
        assertThat(response.totalAmount()).isEqualTo(24.0);
        assertThat(response.restaurantId()).isEqualTo("rest-1");
        verify(cartService).clearCart(userId);
        verify(eventProducer).publish(any());
    }

    @Test
    void placeOrder_withEmptyCart_throwsException() {
        when(cartService.getCart("user-1")).thenReturn(new CartResponse("user-1", List.of(), 0));

        assertThatThrownBy(() -> orderService.placeOrder("user-1", "addr-1"))
            .isInstanceOf(IllegalArgumentException.class)
            .hasMessage("Cart is empty");
    }

    @Test
    void updateStatus_publishesEvent() {
        UUID orderId = UUID.randomUUID();
        Order order = Order.builder()
            .id(orderId).userId("user-1").restaurantId("rest-1")
            .restaurantName("Pizza Place").status(OrderStatus.PLACED)
            .totalAmount(24.0).build();

        when(orderRepository.findById(orderId)).thenReturn(Optional.of(order));
        when(orderRepository.save(any())).thenReturn(order);

        OrderResponse response = orderService.updateStatus(orderId, OrderStatus.CONFIRMED);

        assertThat(response.status()).isEqualTo(OrderStatus.CONFIRMED);
        verify(eventProducer).publish(any());
    }
}
```

- [ ] **Step 7: Implement OrderService**

`services/order-service/src/main/java/com/foodhub/orderservice/service/OrderService.java`:

```java
package com.foodhub.orderservice.service;

import com.foodhub.orderservice.dto.*;
import com.foodhub.orderservice.entity.Order;
import com.foodhub.orderservice.entity.OrderItem;
import com.foodhub.orderservice.entity.OrderStatus;
import com.foodhub.orderservice.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartService cartService;
    private final OrderEventProducer eventProducer;

    @Transactional
    public OrderResponse placeOrder(String userId, String deliveryAddressId) {
        CartResponse cart = cartService.getCart(userId);
        if (cart.items().isEmpty()) {
            throw new IllegalArgumentException("Cart is empty");
        }

        String restaurantId = cart.items().get(0).getRestaurantId();
        String restaurantName = cart.items().get(0).getRestaurantName();

        Order order = Order.builder()
            .userId(userId)
            .restaurantId(restaurantId)
            .restaurantName(restaurantName)
            .status(OrderStatus.PLACED)
            .totalAmount(cart.totalAmount())
            .deliveryAddressId(deliveryAddressId)
            .build();

        List<OrderItem> orderItems = cart.items().stream()
            .map(ci -> OrderItem.builder()
                .itemId(ci.getItemId())
                .itemName(ci.getItemName())
                .price(ci.getPrice())
                .quantity(ci.getQuantity())
                .order(order)
                .build())
            .toList();

        order.setItems(orderItems);
        Order saved = orderRepository.save(order);
        cartService.clearCart(userId);

        publishEvent(saved, "ORDER_PLACED");
        return toResponse(saved);
    }

    @Transactional
    public OrderResponse updateStatus(UUID orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        order.setStatus(newStatus);
        Order saved = orderRepository.save(order);

        publishEvent(saved, "ORDER_" + newStatus.name());
        return toResponse(saved);
    }

    public OrderResponse getOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        return toResponse(order);
    }

    public List<OrderResponse> getUserOrders(String userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
            .map(this::toResponse)
            .toList();
    }

    private void publishEvent(Order order, String eventType) {
        List<OrderEvent.OrderItemDTO> items = order.getItems().stream()
            .map(oi -> OrderEvent.OrderItemDTO.builder()
                .itemId(oi.getItemId())
                .itemName(oi.getItemName())
                .quantity(oi.getQuantity())
                .price(oi.getPrice())
                .build())
            .toList();

        OrderEvent event = OrderEvent.builder()
            .eventId(UUID.randomUUID())
            .eventType(eventType)
            .orderId(order.getId())
            .userId(order.getUserId())
            .restaurantId(order.getRestaurantId())
            .items(items)
            .totalAmount(order.getTotalAmount())
            .status(order.getStatus())
            .timestamp(LocalDateTime.now())
            .build();

        eventProducer.publish(event);
    }

    private OrderResponse toResponse(Order order) {
        List<OrderEvent.OrderItemDTO> items = order.getItems().stream()
            .map(oi -> OrderEvent.OrderItemDTO.builder()
                .itemId(oi.getItemId())
                .itemName(oi.getItemName())
                .quantity(oi.getQuantity())
                .price(oi.getPrice())
                .build())
            .toList();

        return new OrderResponse(
            order.getId(), order.getUserId(), order.getRestaurantId(),
            order.getRestaurantName(), order.getStatus(), order.getTotalAmount(),
            order.getDeliveryAddressId(), items, order.getCreatedAt(), order.getUpdatedAt()
        );
    }
}
```

- [ ] **Step 8: Create OrderController**

`services/order-service/src/main/java/com/foodhub/orderservice/controller/OrderController.java`:

```java
package com.foodhub.orderservice.controller;

import com.foodhub.orderservice.dto.OrderResponse;
import com.foodhub.orderservice.dto.OrderStatusUpdate;
import com.foodhub.orderservice.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestHeader("X-User-Id") String userId,
            @RequestParam(required = false) String deliveryAddressId) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(orderService.placeOrder(userId, deliveryAddressId));
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<OrderResponse> updateStatus(
            @PathVariable UUID orderId,
            @Valid @RequestBody OrderStatusUpdate update) {
        return ResponseEntity.ok(orderService.updateStatus(orderId, update.status()));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderResponse> getOrder(@PathVariable UUID orderId) {
        return ResponseEntity.ok(orderService.getOrder(orderId));
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getUserOrders(
            @RequestHeader("X-User-Id") String userId) {
        return ResponseEntity.ok(orderService.getUserOrders(userId));
    }
}
```

- [ ] **Step 9: Run tests**

```bash
cd services/order-service
mvn test -Dspring.profiles.active=test
```

Expected: All tests PASS.

- [ ] **Step 10: Add order-service to docker-compose.yml**

```yaml
  order-service:
    build:
      context: ./services/order-service
      dockerfile: Dockerfile
    container_name: foodhub-order-service
    environment:
      DB_HOST: postgresql
      DB_PORT: 5432
      DB_USER: foodhub
      DB_PASSWORD: foodhub_pass
      REDIS_HOST: redis
      REDIS_PORT: 6379
      KAFKA_BOOTSTRAP_SERVERS: kafka:9092
    ports:
      - "8083:8083"
    depends_on:
      postgresql:
        condition: service_healthy
      redis:
        condition: service_healthy
      kafka:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:8083/actuator/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5
    networks:
      - foodhub-network
```

- [ ] **Step 11: Commit**

```bash
git add .
git commit -m "feat(order-service): order placement, status tracking, Kafka event publishing"
```

---
