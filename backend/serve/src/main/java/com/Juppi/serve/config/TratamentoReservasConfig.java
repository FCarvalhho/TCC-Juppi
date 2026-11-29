package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.financeiro.dominio.RepositorioCheckouts;
import com.Juppi.serve.reservas.aplicacao.*;
import com.Juppi.serve.reservas.dominio.*;

import org.springframework.context.annotation.*;

import java.time.Clock;

@Configuration
public class TratamentoReservasConfig {
    @Bean
    GerenciarTratamentoReservas gerenciarTratamentoReservas(
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            RepositorioConfiguracaoReservas configuracoes,
            RepositorioTratamentoReservas tratamentos,
            RepositorioBeneficios beneficios,
            RepositorioCheckouts checkouts,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        return new ServicoTratamentoReservas(
                reservas,
                quadras,
                agenda,
                configuracoes,
                tratamentos,
                beneficios,
                checkouts,
                autorizacao,
                politica,
                transacoes,
                relogio);
    }
}
