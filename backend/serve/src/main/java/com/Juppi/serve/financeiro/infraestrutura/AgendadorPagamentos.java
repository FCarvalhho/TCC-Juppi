package com.Juppi.serve.financeiro.infraestrutura;

import com.Juppi.serve.financeiro.aplicacao.ProcessarPagamentos;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableScheduling
@ConditionalOnProperty(name = "juppi.pagamentos.habilitado", havingValue = "true")
public class AgendadorPagamentos {
    private static final Logger LOG = LoggerFactory.getLogger(AgendadorPagamentos.class);
    private final ProcessarPagamentos pagamentos;

    public AgendadorPagamentos(ProcessarPagamentos pagamentos) {
        this.pagamentos = pagamentos;
    }

    @Scheduled(
            fixedDelayString = "${juppi.pagamentos.intervalo-ms:10000}",
            initialDelayString = "${juppi.pagamentos.intervalo-ms:10000}")
    public void processar() {
        try {
            pagamentos.executarPendencias();
        } catch (RuntimeException erro) {
            LOG.error("Falha no processamento financeiro. tipo={}", erro.getClass().getName());
        }
    }
}
