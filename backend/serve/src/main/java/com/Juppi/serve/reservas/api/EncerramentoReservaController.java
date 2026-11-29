package com.Juppi.serve.reservas.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.reservas.api.dto.ReservaResponse;
import com.Juppi.serve.reservas.aplicacao.EncerrarReserva;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gestao/reservas")
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
public class EncerramentoReservaController {
    private final EncerrarReserva encerramento;

    public EncerramentoReservaController(EncerrarReserva encerramento) {
        this.encerramento = encerramento;
    }

    @PostMapping("/{reserva}/concluir")
    public ReservaResponse concluir(Authentication a, @PathVariable UUID reserva) {
        return ReservaResponse.de(encerramento.concluir(id(a), reserva));
    }

    @PostMapping("/{reserva}/ausencia")
    public ReservaResponse ausencia(Authentication a, @PathVariable UUID reserva) {
        return ReservaResponse.de(encerramento.registrarAusencia(id(a), reserva));
    }
}
