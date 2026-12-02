package com.Juppi.serve.financeiro.dominio;

import com.Juppi.serve.reservas.dominio.Reserva;

import java.time.Instant;
import java.util.UUID;

public record CheckoutReserva(
        UUID id,
        Reserva reserva,
        UUID chaveIdempotencia,
        MetodoPagamentoOnline metodo,
        EstadoCheckout estado,
        Instant expiraEm,
        String checkoutExterno,
        String urlPagamento,
        Instant criadoEm) {
    public boolean corresponde(NovaReservaOnline d) {
        return d != null
                && reserva.quadraId().equals(d.quadraId())
                && reserva.esporteId() == d.esporteId()
                && d.inicio() != null
                && reserva.inicio().equals(d.inicio().toInstant())
                && metodo == d.metodo()
                && java.util.Objects.equals(reserva.beneficioId(), d.beneficioId())
                && (reserva.condicoes() == null
                        || (reserva.condicoes().unidadeCobranca()
                                        == com.Juppi.serve
                                                .catalogo
                                                .dominio
                                                .UnidadeCobranca
                                                .POR_SESSAO
                                ? d.quantidadeHoras() == null
                                : reserva.condicoes().duracaoMinutos()
                                        == 60
                                                * (d.quantidadeHoras() == null
                                                        ? 1L
                                                        : d.quantidadeHoras().longValue())));
    }
}
