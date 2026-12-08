package com.Juppi.serve.financeiro.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.financeiro.api.dto.CancelarReservaOnlineRequest;
import com.Juppi.serve.financeiro.api.dto.CheckoutOnlineResponse;
import com.Juppi.serve.financeiro.api.dto.NovaReservaOnlineRequest;
import com.Juppi.serve.financeiro.aplicacao.GerenciarPagamentosOnline;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reservas/online")
@PreAuthorize("hasRole('ATLETA')")
@SecurityRequirement(name = "bearerAuth")
public class PagamentosOnlineController {
    private final GerenciarPagamentosOnline pagamentos;

    public PagamentosOnlineController(GerenciarPagamentosOnline pagamentos) {
        this.pagamentos = pagamentos;
    }

    @PostMapping("/previa")
    public com.Juppi.serve.financeiro.api.dto.PreviaReservaOnlineResponse prever(
            Authentication a, @Valid @RequestBody NovaReservaOnlineRequest dados) {
        return com.Juppi.serve.financeiro.api.dto.PreviaReservaOnlineResponse.de(
                pagamentos.prever(id(a), dados.paraDominio()));
    }

    @GetMapping("/{checkout}/previa-cancelamento")
    public com.Juppi.serve.financeiro.api.dto.CancelamentoPrevistoResponse preverCancelamento(
            Authentication a, @PathVariable UUID checkout) {
        return com.Juppi.serve.financeiro.api.dto.CancelamentoPrevistoResponse.de(
                pagamentos.preverCancelamento(id(a), checkout));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CheckoutOnlineResponse iniciar(
            Authentication a,
            @RequestHeader("Idempotency-Key") UUID chave,
            @Valid @RequestBody NovaReservaOnlineRequest dados) {
        var c = pagamentos.iniciar(id(a), chave, dados.paraDominio());
        return CheckoutOnlineResponse.de(c, pagamentos.recebimentos(id(a), c.id()));
    }

    @GetMapping("/{checkout}")
    public CheckoutOnlineResponse consultar(Authentication a, @PathVariable UUID checkout) {
        return CheckoutOnlineResponse.de(
                pagamentos.consultar(id(a), checkout), pagamentos.recebimentos(id(a), checkout));
    }

    @PostMapping("/{checkout}/sincronizar")
    public CheckoutOnlineResponse sincronizar(Authentication a, @PathVariable UUID checkout) {
        return CheckoutOnlineResponse.de(
                pagamentos.sincronizar(id(a), checkout), pagamentos.recebimentos(id(a), checkout));
    }

    @PostMapping("/{checkout}/cancelar")
    public CheckoutOnlineResponse cancelar(
            Authentication a,
            @PathVariable UUID checkout,
            @Valid @RequestBody CancelarReservaOnlineRequest dados) {
        return CheckoutOnlineResponse.de(
                pagamentos.cancelar(id(a), checkout, dados.motivo()),
                pagamentos.recebimentos(id(a), checkout));
    }
}
