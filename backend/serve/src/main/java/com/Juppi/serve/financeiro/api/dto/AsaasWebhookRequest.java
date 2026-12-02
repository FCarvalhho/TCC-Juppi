package com.Juppi.serve.financeiro.api.dto;

import com.Juppi.serve.financeiro.dominio.EventoProvedor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AsaasWebhookRequest(
        @NotBlank @Size(max = 200) String id,
        @NotBlank @Size(max = 80) String event,
        @Valid Checkout checkout,
        @Valid Payment payment) {
    public record Checkout(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{1,150}") String id,
            @Size(max = 200) String externalReference) {}

    public record Payment(@NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{1,150}") String id) {}

    public EventoProvedor paraDominio() {
        return new EventoProvedor(
                id,
                event,
                checkout == null ? null : checkout.id(),
                payment == null ? null : payment.id(),
                checkout == null ? null : checkout.externalReference());
    }
}
