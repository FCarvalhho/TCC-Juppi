package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.financeiro.dominio.EstadoCheckout;
import com.Juppi.serve.financeiro.dominio.MetodoPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.RecebimentoOnline;
import com.Juppi.serve.reservas.api.dto.ReservaResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CheckoutOnlineResponse(
        UUID id,
        ReservaResponse reserva,
        MetodoPagamentoOnline metodo,
        EstadoCheckout estado,
        Instant expiraEm,
        String urlPagamento,
        String ambiente,
        List<RecebimentoOnlineResponse> recebimentos,
        String avisoPagamento) {
    public static CheckoutOnlineResponse de(
            CheckoutReserva c, List<RecebimentoOnline> recebimentos) {
        return new CheckoutOnlineResponse(
                c.id(),
                ReservaResponse.de(c.reserva()),
                c.metodo(),
                c.estado(),
                c.expiraEm(),
                c.reserva().status()
                                        == com.Juppi.serve
                                                .reservas
                                                .dominio
                                                .StatusReserva
                                                .PAGAMENTO_PENDENTE
                                && c.estado() == EstadoCheckout.AGUARDANDO_PAGAMENTO
                        ? c.urlPagamento()
                        : null,
                c.reserva().remarcadaDeId() != null
                        ? "CREDITO_REMARCACAO"
                        : c.reserva().precoTotal().signum() == 0 ? "BENEFICIO" : "ASAAS_SANDBOX",
                recebimentos.stream().map(RecebimentoOnlineResponse::de).toList(),
                com.Juppi.serve.financeiro.dominio.PoliticaPagamentoOnline.AVISO_CANCELAMENTO);
    }
}
