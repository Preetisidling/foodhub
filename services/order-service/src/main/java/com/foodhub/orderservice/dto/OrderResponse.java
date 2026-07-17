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
