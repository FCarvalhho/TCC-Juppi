package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.reservas.aplicacao.GerenciarConfiguracaoReservas;
import com.Juppi.serve.reservas.aplicacao.GerenciarPresenciais;
import com.Juppi.serve.reservas.aplicacao.ServicoConfiguracaoReservas;
import com.Juppi.serve.reservas.aplicacao.ServicoPresenciais;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioPresenciais;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class PresenciaisConfig {
    @Bean
    GerenciarPresenciais gerenciarPresenciais(
            RepositorioPresenciais presenciais,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        return new ServicoPresenciais(
                presenciais, reservas, quadras, agenda, autorizacao, politica, transacoes, relogio);
    }

    @Bean
    GerenciarConfiguracaoReservas gerenciarConfiguracaoReservas(
            RepositorioConfiguracaoReservas repositorio,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes) {
        return new ServicoConfiguracaoReservas(repositorio, autorizacao, transacoes);
    }
}
