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
