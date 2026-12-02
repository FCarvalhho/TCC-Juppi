package com.Juppi.serve.reservas.api.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record RecebimentoDinheiroRequest(
        @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal valor) {}
