package com.Juppi.serve.catalogo.dominio;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record HorarioDisponivel(
        OffsetDateTime inicio,
        OffsetDateTime fim,
        BigDecimal preco,
        UnidadeCobranca unidadeCobranca,
        int duracaoMinutos) {
    public HorarioDisponivel(OffsetDateTime inicio, OffsetDateTime fim, BigDecimal preco) {
        this(
                inicio,
                fim,
                preco,
                UnidadeCobranca.POR_HORA,
                (int) java.time.Duration.between(inicio, fim).toMinutes());
    }
}
