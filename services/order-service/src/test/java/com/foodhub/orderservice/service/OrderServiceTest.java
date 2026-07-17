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
