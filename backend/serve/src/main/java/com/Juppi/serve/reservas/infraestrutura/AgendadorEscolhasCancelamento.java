package com.Juppi.serve.reservas.infraestrutura;

import com.Juppi.serve.reservas.aplicacao.GerenciarTratamentoReservas;

import org.slf4j.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.*;

@Configuration
@EnableScheduling
@ConditionalOnProperty(
        name = "juppi.reservas.expiracao-habilitada",
        havingValue = "true",
        matchIfMissing = true)
public class AgendadorEscolhasCancelamento {
    private static final Logger LOG = LoggerFactory.getLogger(AgendadorEscolhasCancelamento.class);
    private final GerenciarTratamentoReservas tratamentos;

    public AgendadorEscolhasCancelamento(GerenciarTratamentoReservas tratamentos) {
        this.tratamentos = tratamentos;
    }

    @Scheduled(
            fixedDelayString = "${juppi.reservas.escolhas-intervalo-ms:60000}",
            initialDelayString = "${juppi.reservas.escolhas-intervalo-ms:60000}")
    public void processar() {
        try {
            tratamentos.processarPrazos();
        } catch (RuntimeException erro) {
            LOG.error(
                    "Falha ao processar escolhas de cancelamento. tipo={}",
                    erro.getClass().getName());
        }
    }
}
