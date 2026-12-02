package com.Juppi.serve.reservas.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelamentoPresencialRequest(@NotBlank @Size(max = 1000) String motivo) {}
