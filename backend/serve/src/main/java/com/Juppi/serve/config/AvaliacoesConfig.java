package com.Juppi.serve.config;

import com.Juppi.serve.avaliacoes.aplicacao.*;
import com.Juppi.serve.avaliacoes.dominio.RepositorioAvaliacoes;
import com.Juppi.serve.catalogo.aplicacao.*;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.reservas.aplicacao.*;
import com.Juppi.serve.reservas.dominio.*;

import org.springframework.context.annotation.*;

import java.time.Clock;

@Configuration
public class AvaliacoesConfig {
    @Bean
    GerenciarAvaliacoes gerenciarAvaliacoes(
            RepositorioAvaliacoes avaliacoes,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            ConsultarCatalogo catalogo,
            UnidadeDeTrabalho transacoes) {
        return new ServicoAvaliacoes(avaliacoes, reservas, quadras, catalogo, transacoes);
    }

    @Bean
    EncerrarReserva encerrarReserva(
            RepositorioReservas reservas,
            RegistrarEncerramentoReserva registros,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        return new ServicoEncerramentoReserva(
                reservas, registros, autorizacao, transacoes, relogio);
    }
}
