package com.Juppi.serve.financeiro.dominio;

import com.Juppi.serve.catalogo.dominio.ContextoQuadra;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioCheckouts {
    void bloquearChave(UUID atleta, UUID chave);

    Optional<CheckoutReserva> porChave(UUID atleta, UUID chave);

    Optional<CheckoutReserva> buscar(UUID id);

    Optional<CheckoutReserva> porCheckoutExterno(String id);

    CheckoutReserva criar(
            UUID atleta,
            UUID chave,
            NovaReservaOnline dados,
            ContextoQuadra quadra,
            java.math.BigDecimal valorAPagar);

    void confirmarSemCobranca(UUID checkout);

    void solicitarReembolsoIntegral(UUID reserva);

    Optional<CheckoutReserva> porReserva(UUID reserva);

    void vincular(UUID id, CheckoutProvedor checkout);

    void falharCriacao(UUID id, boolean indeterminado);

    Optional<RecebimentoOnline> recebimento(String id);

    List<RecebimentoOnline> recebimentos(UUID checkout);

    void registrarRecebimento(
            UUID checkout, CobrancaProvedor cobranca, boolean confirmar, String motivo);

    void cancelar(UUID checkout, UUID ator, String motivo, int percentualReembolso);

    void encerrarSemPagamento(UUID checkout);

    List<UUID> proximosParaSincronizar();

    void registrarSincronizacao(UUID checkout);

    List<RecebimentoOnline> reembolsosPendentes();

    boolean reivindicarReembolso(String id);

    void atualizarReembolso(String id, SituacaoRecebimentoOnline situacao);

    void conciliarEstornos(CobrancaProvedor cobranca);

    void receberEvento(EventoProvedor evento);

    List<EventoProvedor> eventosPendentes();

    void concluirEvento(String id);

    void adiarEvento(String id);
}
