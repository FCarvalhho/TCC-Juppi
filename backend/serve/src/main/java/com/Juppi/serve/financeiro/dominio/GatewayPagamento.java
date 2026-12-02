package com.Juppi.serve.financeiro.dominio;

import java.util.List;

public interface GatewayPagamento {
    boolean disponivel();

    CheckoutProvedor criarCheckout(CheckoutReserva checkout);

    List<CobrancaProvedor> listarCobrancas(String checkoutExterno);

    CobrancaProvedor consultarCobranca(String id);

    CobrancaProvedor reembolsarIntegralmente(String id);

    CobrancaProvedor reembolsar(String id, java.math.BigDecimal valor);

    void cancelarCheckout(String id);
}
