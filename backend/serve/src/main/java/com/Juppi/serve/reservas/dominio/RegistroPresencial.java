package com.Juppi.serve.reservas.dominio;

import java.time.OffsetDateTime;
import java.util.UUID;

public record RegistroPresencial(
        UUID quadraId,
        int esporteId,
        ModoInicioPresencial modoInicio,
        OffsetDateTime inicio,
        String nomeCliente,
        String cpfCliente,
        Integer quantidadeHoras) {
    public RegistroPresencial(
            UUID quadraId,
            int esporteId,
            ModoInicioPresencial modoInicio,
            OffsetDateTime inicio,
            String nomeCliente,
            String cpfCliente) {
        this(quadraId, esporteId, modoInicio, inicio, nomeCliente, cpfCliente, null);
    }
}
