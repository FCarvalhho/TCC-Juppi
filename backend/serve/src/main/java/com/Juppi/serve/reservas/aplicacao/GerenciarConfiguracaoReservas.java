package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.reservas.dominio.ConfiguracaoReservas;

import java.util.UUID;

public interface GerenciarConfiguracaoReservas {
    ConfiguracaoReservas consultar(UUID ator, UUID arena);

    ConfiguracaoReservas atualizar(UUID ator, UUID arena, int antecedenciaMinutos);
}
