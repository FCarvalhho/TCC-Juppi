package com.Juppi.serve.reservas.api.dto;

import com.Juppi.serve.reservas.dominio.ConfiguracaoReservas;

import java.util.UUID;

public record ConfiguracaoReservasResponse(UUID arenaId, int antecedenciaMinutos) {
    public static ConfiguracaoReservasResponse de(ConfiguracaoReservas c) {
        return new ConfiguracaoReservasResponse(c.arenaId(), c.antecedenciaMinutos());
    }
}
