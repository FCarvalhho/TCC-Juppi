package com.Juppi.serve.financeiro.dominio;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NovaReservaOnline(
        UUID quadraId,
        int esporteId,
        OffsetDateTime inicio,
        MetodoPagamentoOnline metodo,
        Integer quantidadeHoras,
        UUID beneficioId) {
    public NovaReservaOnline(
            UUID quadraId, int esporteId, OffsetDateTime inicio, MetodoPagamentoOnline metodo) {
        this(quadraId, esporteId, inicio, metodo, null, null);
    }
}
