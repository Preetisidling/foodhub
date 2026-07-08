package com.foodhub.orderservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record CartRequest(@Valid @NotNull CartItem item) {}
