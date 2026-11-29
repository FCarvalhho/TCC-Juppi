package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.reservas.dominio.ConfiguracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;

import java.util.UUID;

public final class ServicoConfiguracaoReservas implements GerenciarConfiguracaoReservas {
    private final RepositorioConfiguracaoReservas configuracoes;
    private final AutorizacaoCatalogo autorizacao;
    private final UnidadeDeTrabalho transacoes;

    public ServicoConfiguracaoReservas(
            RepositorioConfiguracaoReservas configuracoes,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes) {
        this.configuracoes = configuracoes;
        this.autorizacao = autorizacao;
        this.transacoes = transacoes;
    }

    public ConfiguracaoReservas consultar(UUID ator, UUID arena) {
        autorizacao.arenaDoUsuario(ator, arena);
        return configuracoes.buscar(arena);
    }

    public ConfiguracaoReservas atualizar(UUID ator, UUID arena, int minutos) {
        return transacoes.executar(() -> {
            autorizacao.arenaDoUsuario(ator, arena);
            var configuracao = new ConfiguracaoReservas(arena, minutos);
            configuracoes.salvar(configuracao, ator);
            return configuracao;
        });
    }
}
