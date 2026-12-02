package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.financeiro.aplicacao.ServicoPagamentosOnline;
import com.Juppi.serve.financeiro.dominio.GatewayPagamento;
import com.Juppi.serve.financeiro.dominio.PoliticaPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.RepositorioCheckouts;
import com.Juppi.serve.financeiro.infraestrutura.AutenticadorWebhookAsaas;
import com.Juppi.serve.financeiro.infraestrutura.asaas.AsaasSandboxGateway;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import tools.jackson.databind.json.JsonMapper;

import java.time.Clock;

@Configuration
public class PagamentosConfig {
    @Bean
    GatewayPagamento gatewayPagamento(
            @Value("${juppi.pagamentos.habilitado:false}") boolean habilitado,
            @Value("${juppi.pagamentos.asaas.api-key:}") String chave,
            @Value("${juppi.pagamentos.url-retorno:http://localhost:5173}") String retorno,
            Clock relogio) {
        return new AsaasSandboxGateway(
                habilitado,
                chave,
                retorno,
                JsonMapper.builder().findAndAddModules().build(),
                relogio);
    }

    @Bean
    AutenticadorWebhookAsaas autenticadorWebhookAsaas(
            @Value("${juppi.pagamentos.habilitado:false}") boolean habilitado,
            @Value("${juppi.pagamentos.asaas.webhook-token:}") String token) {
        if (habilitado && token.length() < 32)
            throw new IllegalStateException(
                    "Configure um token de webhook com pelo menos 32 caracteres para habilitar"
                            + " pagamentos.");
        return new AutenticadorWebhookAsaas(habilitado, token);
    }

    @Bean
    ServicoPagamentosOnline servicoPagamentosOnline(
            RepositorioCheckouts checkouts,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            RepositorioIdentidade usuarios,
            RepositorioConfiguracaoReservas configuracoes,
            PoliticaAgenda politica,
            GatewayPagamento gateway,
            UnidadeDeTrabalho transacoes,
            Clock relogio,
            com.Juppi.serve.reservas.dominio.RepositorioBeneficios beneficios) {
        return new ServicoPagamentosOnline(
                checkouts,
                reservas,
                quadras,
                agenda,
                usuarios,
                configuracoes,
                politica,
                new PoliticaPagamentoOnline(),
                gateway,
                transacoes,
                relogio,
                beneficios);
    }
}
