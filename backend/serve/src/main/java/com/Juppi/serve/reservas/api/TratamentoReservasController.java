package com.Juppi.serve.reservas.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.financeiro.api.dto.CheckoutOnlineResponse;
import com.Juppi.serve.financeiro.aplicacao.GerenciarPagamentosOnline;
import com.Juppi.serve.reservas.api.dto.*;
import com.Juppi.serve.reservas.aplicacao.GerenciarTratamentoReservas;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth")
public class TratamentoReservasController {
    private final GerenciarTratamentoReservas tratamentos;
    private final GerenciarPagamentosOnline pagamentos;

    public TratamentoReservasController(
            GerenciarTratamentoReservas tratamentos, GerenciarPagamentosOnline pagamentos) {
        this.tratamentos = tratamentos;
        this.pagamentos = pagamentos;
    }

    @PostMapping("/gestao/reservas/{reserva}/cancelar-online")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public CancelamentoArenaResponse cancelar(
            Authentication a,
            @PathVariable UUID reserva,
            @Valid @RequestBody CancelamentoArenaRequest dados) {
        return CancelamentoArenaResponse.de(
                tratamentos.cancelarArena(id(a), reserva, dados.paraDominio()));
    }

    @GetMapping("/reservas/{reserva}/cancelamento-arena")
    public CancelamentoArenaResponse consultar(Authentication a, @PathVariable UUID reserva) {
        return CancelamentoArenaResponse.de(tratamentos.consultar(id(a), reserva));
    }

    @PostMapping("/reservas/{reserva}/cancelamento-arena/reembolso")
    @PreAuthorize("hasRole('ATLETA')")
    public CancelamentoArenaResponse reembolsar(Authentication a, @PathVariable UUID reserva) {
        return CancelamentoArenaResponse.de(tratamentos.escolherReembolso(id(a), reserva));
    }

    @PostMapping("/reservas/{reserva}/cancelamento-arena/remarcar")
    @PreAuthorize("hasRole('ATLETA')")
    public CheckoutOnlineResponse remarcar(
            Authentication a,
            @PathVariable UUID reserva,
            @Valid @RequestBody RemarcacaoRequest dados) {
        var c = tratamentos.remarcar(id(a), reserva, dados.quadraId(), dados.inicio());
        return CheckoutOnlineResponse.de(c, pagamentos.recebimentos(id(a), c.id()));
    }

    @GetMapping("/usuarios/eu/beneficios")
    @PreAuthorize("hasRole('ATLETA')")
    public List<BeneficioReservaResponse> beneficios(
            Authentication a, @RequestParam(defaultValue = "0") int pagina) {
        return tratamentos.beneficios(id(a), pagina).stream()
                .map(BeneficioReservaResponse::de)
                .toList();
    }
}
