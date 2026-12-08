package com.Juppi.serve.catalogo.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.catalogo.api.dto.ModalidadeRequest;
import com.Juppi.serve.catalogo.api.dto.ModalidadeResponse;
import com.Juppi.serve.catalogo.aplicacao.GerenciarModalidades;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gestao/arenas/{arena}/modalidades")
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
public class GestaoModalidadesController {
    private final GerenciarModalidades modalidades;

    public GestaoModalidadesController(GerenciarModalidades modalidades) {
        this.modalidades = modalidades;
    }

    @PostMapping
    public ModalidadeResponse disponibilizar(
            Authentication autenticacao,
            @PathVariable UUID arena,
            @Valid @RequestBody ModalidadeRequest dados) {
        return ModalidadeResponse.de(
                modalidades.disponibilizarNaArena(id(autenticacao), arena, dados.paraDominio()));
    }

    @GetMapping
    public List<ModalidadeResponse> listar(
            Authentication autenticacao,
            @PathVariable UUID arena,
            @RequestParam(defaultValue = "") String nome,
            @RequestParam(defaultValue = "0") int pagina) {
        return modalidades.listarDaArena(id(autenticacao), arena, nome, pagina).stream()
                .map(ModalidadeResponse::de)
                .toList();
    }
}
