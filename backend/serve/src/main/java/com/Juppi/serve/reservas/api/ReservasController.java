package com.Juppi.serve.reservas.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.reservas.api.dto.ReservaResponse;
import com.Juppi.serve.reservas.aplicacao.ConsultarReservas;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1")
public class ReservasController {
    private final ConsultarReservas reservas;

    public ReservasController(ConsultarReservas reservas) {
        this.reservas = reservas;
    }

    @PostMapping("/reservas")
    @PreAuthorize("hasRole('ATLETA')")
    @Deprecated
    public ReservaResponse solicitar(Authentication a) {
        throw new com.Juppi.serve.comum.dominio.FalhaNegocio(
                com.Juppi.serve.comum.dominio.CodigoErro.ACESSO_NEGADO,
                "Reservas presenciais são registradas exclusivamente pelo gestor da arena.");
    }

    @GetMapping("/reservas/minhas")
    @PreAuthorize("hasRole('ATLETA')")
    public List<ReservaResponse> minhas(
            Authentication a, @RequestParam(defaultValue = "0") int pagina) {
        return reservas.minhas(id(a), pagina).stream().map(ReservaResponse::de).toList();
    }

    @GetMapping("/reservas/{id}")
    public ReservaResponse consultar(Authentication a, @PathVariable UUID id) {
        return ReservaResponse.de(reservas.consultar(id(a), id));
    }

    @GetMapping("/gestao/arenas/{id}/reservas")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public List<ReservaResponse> daArena(
            Authentication a, @PathVariable UUID id, @RequestParam(defaultValue = "0") int pagina) {
        return reservas.daArena(id(a), id, pagina).stream().map(ReservaResponse::de).toList();
    }
}
