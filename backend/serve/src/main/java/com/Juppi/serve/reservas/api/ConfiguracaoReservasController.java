package com.Juppi.serve.reservas.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.reservas.api.dto.ConfiguracaoReservasRequest;
import com.Juppi.serve.reservas.api.dto.ConfiguracaoReservasResponse;
import com.Juppi.serve.reservas.aplicacao.GerenciarConfiguracaoReservas;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gestao/arenas/{arena}/configuracao-reservas")
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
public class ConfiguracaoReservasController {
    private final GerenciarConfiguracaoReservas configuracoes;

    public ConfiguracaoReservasController(GerenciarConfiguracaoReservas configuracoes) {
        this.configuracoes = configuracoes;
    }

    @GetMapping
    public ConfiguracaoReservasResponse consultar(Authentication a, @PathVariable UUID arena) {
        return ConfiguracaoReservasResponse.de(configuracoes.consultar(id(a), arena));
    }

    @PutMapping
    public ConfiguracaoReservasResponse atualizar(
            Authentication a,
            @PathVariable UUID arena,
            @Valid @RequestBody ConfiguracaoReservasRequest dados) {
        return ConfiguracaoReservasResponse.de(
                configuracoes.atualizar(id(a), arena, dados.antecedenciaMinutos()));
    }
}
