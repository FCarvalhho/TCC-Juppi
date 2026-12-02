package com.Juppi.serve.reservas.infraestrutura;

import com.Juppi.serve.reservas.aplicacao.ExpirarReservas;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableScheduling
@ConditionalOnProperty(
        name = "juppi.reservas.expiracao-habilitada",
        havingValue = "true",
        matchIfMissing = true)
public class AgendadorExpiracaoReservas {
    private static final Logger LOG = LoggerFactory.getLogger(AgendadorExpiracaoReservas.class);
    private final ExpirarReservas expiracao;

    public AgendadorExpiracaoReservas(ExpirarReservas expiracao) {
        this.expiracao = expiracao;
    }

    @Scheduled(
            fixedDelayString = "${juppi.reservas.expiracao-intervalo-ms:60000}",
            initialDelayString = "${juppi.reservas.expiracao-intervalo-ms:60000}")
    public void expirar() {
        try {
            int total = expiracao.expirarLegado();
            if (total > 0) LOG.info("Reservas legadas expiradas: {}", total);
        } catch (RuntimeException erro) {
            LOG.error("Falha na expiração de reservas legadas. tipo={}", erro.getClass().getName());
        }
    }
}
