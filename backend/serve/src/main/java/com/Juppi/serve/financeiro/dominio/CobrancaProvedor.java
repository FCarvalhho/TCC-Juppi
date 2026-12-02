package com.Juppi.serve.financeiro.dominio;

import java.math.BigDecimal;

public record CobrancaProvedor(
        String id,
        String checkoutExterno,
        String referenciaExterna,
        BigDecimal valor,
        MetodoPagamentoOnline metodo,
        String status,
        java.util.List<EstornoProvedor> estornos) {
    public CobrancaProvedor {
        estornos = estornos == null ? java.util.List.of() : java.util.List.copyOf(estornos);
    }

    public CobrancaProvedor(
            String id,
            String checkoutExterno,
            String referenciaExterna,
            BigDecimal valor,
            MetodoPagamentoOnline metodo,
            String status) {
        this(id, checkoutExterno, referenciaExterna, valor, metodo, status, java.util.List.of());
    }

    public BigDecimal valorDevolvido() {
        return estornos.stream()
                .filter(e -> "DONE".equals(e.status()))
                .map(EstornoProvedor::valor)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public boolean paga() {
        return "RECEIVED".equals(status)
                || "PARTIALLY_REFUNDED".equals(status)
                || (metodo == MetodoPagamentoOnline.CARTAO_CREDITO && "CONFIRMED".equals(status));
    }

    public boolean reembolsada() {
        return "REFUNDED".equals(status);
    }

    public boolean reembolsoEmAndamento() {
        return "REFUND_REQUESTED".equals(status)
                || "REFUND_IN_PROGRESS".equals(status)
                || estornos.stream().anyMatch(e -> "PENDING".equals(e.status()));
    }
}
