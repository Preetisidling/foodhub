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
