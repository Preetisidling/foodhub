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
