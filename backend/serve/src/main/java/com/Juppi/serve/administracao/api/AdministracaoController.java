package com.Juppi.serve.administracao.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.administracao.api.dto.ArenaAdministrativaResponse;
import com.Juppi.serve.administracao.api.dto.ProprietarioResponse;
import com.Juppi.serve.administracao.api.dto.RejeicaoProprietarioRequest;
import com.Juppi.serve.administracao.aplicacao.AdministrarCatalogo;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/administracao")
public class AdministracaoController {
    private final AdministrarCatalogo administracao;

    public AdministracaoController(AdministrarCatalogo administracao) {
        this.administracao = administracao;
    }

    @GetMapping("/proprietarios")
    public List<ProprietarioResponse> proprietarios(@RequestParam(defaultValue = "0") int pagina) {
        return administracao.proprietarios(pagina).stream().map(ProprietarioResponse::de).toList();
    }

    @GetMapping("/arenas")
    public List<ArenaAdministrativaResponse> arenas(@RequestParam(defaultValue = "0") int pagina) {
        return administracao.arenas(pagina).stream().map(ArenaAdministrativaResponse::de).toList();
    }

    @PostMapping("/proprietarios/{id}/aprovar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void aprovarProprietario(Authentication a, @PathVariable UUID id) {
        administracao.aprovarProprietario(id(a), id);
    }

    @PostMapping("/proprietarios/{id}/rejeitar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void rejeitarProprietario(
            Authentication a,
            @PathVariable UUID id,
            @Valid @RequestBody RejeicaoProprietarioRequest dados) {
        administracao.rejeitarProprietario(id(a), id, dados.motivo());
    }

    @PostMapping("/arenas/{id}/aprovar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void aprovarArena(Authentication a, @PathVariable UUID id) {
        administracao.aprovarArena(id(a), id);
    }

    @PostMapping("/arenas/{id}/rejeitar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void rejeitarArena(Authentication a, @PathVariable UUID id) {
        administracao.rejeitarArena(id(a), id);
    }
}
