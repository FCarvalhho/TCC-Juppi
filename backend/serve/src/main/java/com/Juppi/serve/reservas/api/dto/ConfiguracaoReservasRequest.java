package com.Juppi.serve.reservas.api.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ConfiguracaoReservasRequest(@NotNull @Min(15) Integer antecedenciaMinutos) {}
