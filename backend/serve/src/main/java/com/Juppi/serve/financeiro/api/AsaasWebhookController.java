package com.Juppi.serve.financeiro.api;

import com.Juppi.serve.financeiro.api.dto.AsaasWebhookRequest;
import com.Juppi.serve.financeiro.aplicacao.ProcessarPagamentos;
import com.Juppi.serve.financeiro.aplicacao.ValidarOrigemPagamento;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/webhooks/asaas")
public class AsaasWebhookController {
    private final ValidarOrigemPagamento autenticador;
    private final ProcessarPagamentos processamento;

    public AsaasWebhookController(
            ValidarOrigemPagamento autenticador, ProcessarPagamentos processamento) {
        this.autenticador = autenticador;
        this.processamento = processamento;
    }

    @PostMapping
    public void receber(
            @RequestHeader(value = "asaas-access-token", required = false) String token,
            @Valid @RequestBody AsaasWebhookRequest evento) {
        autenticador.validar(token);
        processamento.receber(evento.paraDominio());
    }
}
