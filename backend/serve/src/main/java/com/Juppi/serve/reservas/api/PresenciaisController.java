package com.Juppi.serve.reservas.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.reservas.api.dto.CancelamentoPresencialRequest;
import com.Juppi.serve.reservas.api.dto.RecebimentoDinheiroRequest;
import com.Juppi.serve.reservas.api.dto.RegistroPresencialRequest;
import com.Juppi.serve.reservas.api.dto.ReservaPresencialResponse;
import com.Juppi.serve.reservas.aplicacao.GerenciarPresenciais;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gestao")
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
public class PresenciaisController {
    private final GerenciarPresenciais presenciais;

    public PresenciaisController(GerenciarPresenciais presenciais) {
        this.presenciais = presenciais;
    }

    @PostMapping("/arenas/{arena}/reservas-presenciais")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservaPresencialResponse registrar(
            Authentication a,
            @PathVariable UUID arena,
            @Valid @RequestBody RegistroPresencialRequest dados) {
        return ReservaPresencialResponse.de(
                presenciais.registrar(id(a), arena, dados.paraDominio()));
    }

    @GetMapping("/reservas-presenciais/{reserva}")
    public ReservaPresencialResponse consultar(Authentication a, @PathVariable UUID reserva) {
        return ReservaPresencialResponse.de(presenciais.consultar(id(a), reserva));
    }

    @PostMapping("/reservas-presenciais/{reserva}/recebimento-dinheiro")
    public ReservaPresencialResponse receber(
            Authentication a,
            @PathVariable UUID reserva,
            @Valid @RequestBody RecebimentoDinheiroRequest dados) {
        return ReservaPresencialResponse.de(presenciais.receber(id(a), reserva, dados.valor()));
    }

    @PostMapping("/reservas-presenciais/{reserva}/cancelar")
    public ReservaPresencialResponse cancelar(
            Authentication a,
            @PathVariable UUID reserva,
            @Valid @RequestBody CancelamentoPresencialRequest dados) {
        return ReservaPresencialResponse.de(presenciais.cancelar(id(a), reserva, dados.motivo()));
    }
}
