package com.Juppi.serve.financeiro.aplicacao;

import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.financeiro.dominio.NovaReservaOnline;
import com.Juppi.serve.financeiro.dominio.RecebimentoOnline;

import java.util.List;
import java.util.UUID;

public interface GerenciarPagamentosOnline {
    com.Juppi.serve.financeiro.dominio.PreviaReservaOnline prever(
            UUID atleta, NovaReservaOnline dados);

    com.Juppi.serve.financeiro.dominio.CancelamentoPrevisto preverCancelamento(
            UUID atleta, UUID checkout);

    CheckoutReserva iniciar(UUID atleta, UUID chaveIdempotencia, NovaReservaOnline dados);

    CheckoutReserva consultar(UUID atleta, UUID checkout);

    List<RecebimentoOnline> recebimentos(UUID atleta, UUID checkout);

    CheckoutReserva sincronizar(UUID atleta, UUID checkout);

    CheckoutReserva cancelar(UUID atleta, UUID checkout, String motivo);
}
