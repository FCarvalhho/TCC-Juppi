package com.Juppi.serve.financeiro.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CancelarReservaOnlineRequest(@NotBlank @Size(max = 1000) String motivo) {}
