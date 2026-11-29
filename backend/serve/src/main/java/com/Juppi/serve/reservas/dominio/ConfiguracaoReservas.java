package com.Juppi.serve.reservas.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.util.UUID;

public record ConfiguracaoReservas(UUID arenaId, int antecedenciaMinutos) {
    public static final int PADRAO_MINUTOS = 30;
    public static final int MINIMO_MINUTOS = 15;

    public ConfiguracaoReservas {
        exigir(
                arenaId != null && antecedenciaMinutos >= MINIMO_MINUTOS,
                ENTRADA_INVALIDA,
                "A antecedência on-line deve ser de pelo menos 15 minutos.");
    }
}
