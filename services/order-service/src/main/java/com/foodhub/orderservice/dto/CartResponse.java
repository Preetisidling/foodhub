package com.foodhub.orderservice.dto;

import java.util.List;

public record CartResponse(
    String userId,
    List<CartItem> items,
    double totalAmount
) {}
