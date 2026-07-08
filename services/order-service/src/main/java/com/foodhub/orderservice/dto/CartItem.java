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
