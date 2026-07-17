package com.foodhub.orderservice.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.foodhub.orderservice.dto.OrderEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderEventProducer {

    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;
    private static final String CHANNEL = "order-events";

    public void publish(OrderEvent event) {
        try {
            String message = objectMapper.writeValueAsString(event);
            redisTemplate.convertAndSend(CHANNEL, message);
            log.info("Published event: {} for order: {}", event.getEventType(), event.getOrderId());
        } catch (Exception e) {
            log.error("Failed to publish event for order: {}", event.getOrderId(), e);
        }
    }
}
