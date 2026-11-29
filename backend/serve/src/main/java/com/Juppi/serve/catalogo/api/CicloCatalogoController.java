package com.Juppi.serve.catalogo.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.catalogo.aplicacao.GerenciarCicloCatalogo;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/gestao")
public class CicloCatalogoController {
    private final GerenciarCicloCatalogo catalogo;

    public CicloCatalogoController(GerenciarCicloCatalogo catalogo) {
        this.catalogo = catalogo;
    }

    @PostMapping("/arenas/{id}/pausar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pausarArena(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.pausarArena(id(autenticacao), id);
    }

    @PostMapping("/arenas/{id}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reativarArena(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.reativarArena(id(autenticacao), id);
    }

    @DeleteMapping("/arenas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirArena(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.excluirArena(id(autenticacao), id);
    }

    @PostMapping("/quadras/{id}/pausar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pausarQuadra(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.pausarQuadra(id(autenticacao), id);
    }

    @PostMapping("/quadras/{id}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reativarQuadra(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.reativarQuadra(id(autenticacao), id);
    }

    @DeleteMapping("/quadras/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirQuadra(Authentication autenticacao, @PathVariable UUID id) {
        catalogo.excluirQuadra(id(autenticacao), id);
    }
}
