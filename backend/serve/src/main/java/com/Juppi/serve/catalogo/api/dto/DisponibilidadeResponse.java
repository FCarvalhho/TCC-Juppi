package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.HorarioDisponivel;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record DisponibilidadeResponse(
        OffsetDateTime inicio,
        OffsetDateTime fim,
        BigDecimal preco,
        UnidadeCobranca unidadeCobranca,
        int duracaoMinutos) {

    public static DisponibilidadeResponse de(HorarioDisponivel h) {
        return new DisponibilidadeResponse(
                h.inicio(), h.fim(), h.preco(), h.unidadeCobranca(), h.duracaoMinutos());
    }
}
