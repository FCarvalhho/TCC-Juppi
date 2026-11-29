package com.Juppi.serve.avaliacoes.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.avaliacoes.api.dto.*;
import com.Juppi.serve.avaliacoes.aplicacao.GerenciarAvaliacoes;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class AvaliacoesController {
    private final GerenciarAvaliacoes avaliacoes;

    public AvaliacoesController(GerenciarAvaliacoes avaliacoes) {
        this.avaliacoes = avaliacoes;
    }

    @PostMapping("/avaliacoes")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ATLETA')")
    @SecurityRequirement(name = "bearerAuth")
    public AvaliacaoResponse registrar(
            Authentication a, @Valid @RequestBody NovaAvaliacaoRequest dados) {
        return AvaliacaoResponse.de(
                avaliacoes.registrar(id(a), dados.reservaId(), dados.nota(), dados.comentario()));
    }

    @GetMapping("/catalogo/arenas/{arena}/avaliacoes")
    public List<AvaliacaoResponse> daArena(
            @PathVariable UUID arena, @RequestParam(defaultValue = "0") int pagina) {
        return avaliacoes.daArena(arena, pagina).stream().map(AvaliacaoResponse::de).toList();
    }

    @GetMapping("/catalogo/quadras/{quadra}/avaliacoes")
    public List<AvaliacaoResponse> daQuadra(
            @PathVariable UUID quadra, @RequestParam(defaultValue = "0") int pagina) {
        return avaliacoes.daQuadra(quadra, pagina).stream().map(AvaliacaoResponse::de).toList();
    }

    @GetMapping("/catalogo/arenas/{arena}/reputacao")
    public ReputacaoResponse arena(@PathVariable UUID arena) {
        return ReputacaoResponse.de(avaliacoes.reputacaoArena(arena));
    }

    @GetMapping("/catalogo/quadras/{quadra}/reputacao")
    public ReputacaoResponse quadra(@PathVariable UUID quadra) {
        return ReputacaoResponse.de(avaliacoes.reputacaoQuadra(quadra));
    }
}
