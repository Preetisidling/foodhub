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
