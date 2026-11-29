package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.financeiro.dominio.MetodoPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.NovaReservaOnline;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NovaReservaOnlineRequest(
        @NotNull UUID quadraId,
        @Positive int esporteId,
        @NotNull OffsetDateTime inicio,
        MetodoPagamentoOnline metodo,
        @Positive Integer quantidadeHoras,
        UUID beneficioId) {
    public NovaReservaOnline paraDominio() {
        return new NovaReservaOnline(
                quadraId, esporteId, inicio, metodo, quantidadeHoras, beneficioId);
    }
}
