package com.Juppi.serve.catalogo.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.catalogo.api.dto.ArenaRequest;
import com.Juppi.serve.catalogo.api.dto.ArenaResponse;
import com.Juppi.serve.catalogo.api.dto.HorarioRequest;
import com.Juppi.serve.catalogo.api.dto.HorarioResponse;
import com.Juppi.serve.catalogo.api.dto.QuadraGerenciadaResponse;
import com.Juppi.serve.catalogo.api.dto.QuadraRequest;
import com.Juppi.serve.catalogo.aplicacao.GerenciarArenas;
import com.Juppi.serve.catalogo.aplicacao.GerenciarFuncionamento;
import com.Juppi.serve.catalogo.aplicacao.GerenciarQuadras;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@Validated
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/gestao")
public class GestaoCatalogoController {
    private final GerenciarArenas arenas;
    private final GerenciarQuadras quadras;
    private final GerenciarFuncionamento funcionamento;

    public GestaoCatalogoController(
            GerenciarArenas arenas,
            GerenciarQuadras quadras,
            GerenciarFuncionamento funcionamento) {
        this.arenas = arenas;
        this.quadras = quadras;
        this.funcionamento = funcionamento;
    }

    @GetMapping("/arenas")
    public List<ArenaResponse> arenas(Authentication autenticacao) {
        return arenas.listar(id(autenticacao)).stream().map(ArenaResponse::de).toList();
    }

    @GetMapping("/arenas/{id}")
    public ArenaResponse arena(Authentication autenticacao, @PathVariable UUID id) {
        return ArenaResponse.de(arenas.consultar(id(autenticacao), id));
    }

    @PostMapping("/arenas")
    @ResponseStatus(HttpStatus.CREATED)
    public ArenaResponse criarArena(
            Authentication autenticacao, @Valid @RequestBody ArenaRequest dados) {
        return ArenaResponse.de(arenas.criar(id(autenticacao), dados.paraDominio()));
    }

    @PutMapping("/arenas/{id}")
    public ArenaResponse atualizarArena(
            Authentication autenticacao,
            @PathVariable UUID id,
            @Valid @RequestBody ArenaRequest dados) {
        return ArenaResponse.de(arenas.atualizar(id(autenticacao), id, dados.paraDominio()));
    }

    @GetMapping("/arenas/{id}/quadras")
    public List<QuadraGerenciadaResponse> quadras(
            Authentication autenticacao, @PathVariable UUID id) {
        return quadras.listar(id(autenticacao), id).stream()
                .map(QuadraGerenciadaResponse::de)
                .toList();
    }

    @GetMapping("/quadras/{id}")
    public QuadraGerenciadaResponse consultarQuadra(
            Authentication autenticacao, @PathVariable UUID id) {
        return QuadraGerenciadaResponse.de(quadras.consultar(id(autenticacao), id));
    }

    @PostMapping("/arenas/{id}/quadras")
    @ResponseStatus(HttpStatus.CREATED)
    public QuadraGerenciadaResponse criarQuadra(
            Authentication autenticacao,
            @PathVariable UUID id,
            @Valid @RequestBody QuadraRequest dados) {
        return QuadraGerenciadaResponse.de(
                quadras.criar(id(autenticacao), id, dados.paraDominio()));
    }

    @PutMapping("/quadras/{id}")
    public QuadraGerenciadaResponse atualizarQuadra(
            Authentication autenticacao,
            @PathVariable UUID id,
            @Valid @RequestBody QuadraRequest dados) {
        return QuadraGerenciadaResponse.de(
                quadras.atualizar(id(autenticacao), id, dados.paraDominio()));
    }

    @GetMapping("/quadras/{id}/horarios")
    public List<HorarioResponse> horarios(Authentication autenticacao, @PathVariable UUID id) {
        return funcionamento.consultar(id(autenticacao), id).stream()
                .map(HorarioResponse::de)
                .toList();
    }

    @PutMapping("/quadras/{id}/horarios")
    public List<HorarioResponse> definirHorarios(
            Authentication autenticacao,
            @PathVariable UUID id,
            @RequestBody @Size(max = 28) List<@NotNull @Valid HorarioRequest> dados) {
        return funcionamento
                .substituir(
                        id(autenticacao),
                        id,
                        dados.stream().map(HorarioRequest::paraDominio).toList())
                .stream()
                .map(HorarioResponse::de)
                .toList();
    }
}
