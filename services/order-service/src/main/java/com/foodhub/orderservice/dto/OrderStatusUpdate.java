package com.foodhub.orderservice.dto;

import com.foodhub.orderservice.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdate(@NotNull OrderStatus status) {}
