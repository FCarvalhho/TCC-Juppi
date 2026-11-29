package com.Juppi.serve.financeiro.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.time.Duration;
import java.time.Instant;

public final class PoliticaPagamentoOnline {
    public static final Duration RETENCAO_MAXIMA = Duration.ofMinutes(15);
    public static final String AVISO_CANCELAMENTO =
            "Cancelamento com mais de 6 horas de antecedência: devolução integral. Com 6 horas ou menos, antes do início: devolução de 50%. Após o início ou em caso de falta: sem reembolso. Não há prazo gratuito após o pagamento.";

    public void validarAntecedencia(Instant agora, Instant inicio, int minutos) {
        exigir(
                minutos >= 15
                        && inicio != null
                        && !inicio.isBefore(agora.plus(Duration.ofMinutes(minutos))),
                ENTRADA_INVALIDA,
                "Respeite a antecedência mínima da arena: " + minutos + " minutos.");
    }

    public boolean podeCancelar(Instant agora, Instant inicio, Instant confirmacao) {
        return agora.isBefore(inicio);
    }

    public CancelamentoPrevisto preverCancelamento(
            Instant agora, Instant inicio, java.math.BigDecimal pago) {
        exigir(
                agora != null && inicio != null && pago != null && pago.signum() >= 0,
                ENTRADA_INVALIDA,
                "Dados de cancelamento inválidos.");
        boolean permitido = agora.isBefore(inicio);
        int percentual =
                !permitido ? 0 : agora.isBefore(inicio.minus(Duration.ofHours(6))) ? 100 : 50;
        var reembolso =
                pago.multiply(java.math.BigDecimal.valueOf(percentual))
                        .divide(
                                java.math.BigDecimal.valueOf(100),
                                2,
                                java.math.RoundingMode.HALF_UP);
        return new CancelamentoPrevisto(
                permitido,
                percentual,
                pago,
                reembolso,
                pago.subtract(reembolso),
                AVISO_CANCELAMENTO);
    }

    public int minutosCheckout(Instant agora, Instant expira) {
        long minutos = Duration.between(agora, expira).minusSeconds(30).toMinutes();
        exigir(minutos >= 10, ENTRADA_INVALIDA, "Tempo insuficiente para iniciar o checkout.");
        return (int) Math.min(14, minutos);
    }
}
