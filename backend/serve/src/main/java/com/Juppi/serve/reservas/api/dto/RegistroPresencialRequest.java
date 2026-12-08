package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.ModoInicioPresencial;
import com.Juppi.serve.reservas.dominio.RegistroPresencial;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RegistroPresencialRequest(
        @NotNull UUID quadraId,
        @Positive int esporteId,
        @NotNull ModoInicioPresencial modoInicio,
        OffsetDateTime inicio,
        @Size(max = 200) String nomeCliente,
        @Size(max = 11) String cpfCliente,
        @Positive Integer quantidadeHoras) {
    public RegistroPresencial paraDominio() {
        return new RegistroPresencial(
                quadraId, esporteId, modoInicio, inicio, nomeCliente, cpfCliente, quantidadeHoras);
    }
}
