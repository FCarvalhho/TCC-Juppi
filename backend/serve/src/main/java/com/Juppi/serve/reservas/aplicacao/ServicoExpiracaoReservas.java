package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;

public final class ServicoExpiracaoReservas implements ExpirarReservas {
    private final RepositorioReservas reservas;
    private final UnidadeDeTrabalho transacoes;

    public ServicoExpiracaoReservas(RepositorioReservas reservas, UnidadeDeTrabalho transacoes) {
        this.reservas = reservas;
        this.transacoes = transacoes;
    }

    @Override
    public int expirarLegado() {
        return transacoes.executar(reservas::expirarLegado);
    }
}
