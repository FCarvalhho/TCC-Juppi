package com.Juppi.serve.identidade.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.identidade.api.dto.AdicionarAtletaRequest;
import com.Juppi.serve.identidade.api.dto.AdicionarProprietarioRequest;
import com.Juppi.serve.identidade.api.dto.AtletaDetalhadoResponse;
import com.Juppi.serve.identidade.api.dto.AtualizarAtletaRequest;
import com.Juppi.serve.identidade.api.dto.AtualizarProprietarioRequest;
import com.Juppi.serve.identidade.api.dto.CadastroResponse;
import com.Juppi.serve.identidade.api.dto.DesativacaoPerfilResponse;
import com.Juppi.serve.identidade.api.dto.PerfilResponse;
import com.Juppi.serve.identidade.api.dto.ProprietarioDetalhadoResponse;
import com.Juppi.serve.identidade.aplicacao.DesativarPerfis;
import com.Juppi.serve.identidade.aplicacao.GerenciarPerfis;
import com.Juppi.serve.identidade.aplicacao.GerenciarPreferenciasAtleta;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/usuarios/eu")
public class PerfilController {
    private final GerenciarPerfis perfis;
    private final DesativarPerfis desativacao;
    private final GerenciarPreferenciasAtleta preferencias;

    public PerfilController(
            GerenciarPerfis perfis,
            DesativarPerfis desativacao,
            GerenciarPreferenciasAtleta preferencias) {
        this.perfis = perfis;
        this.desativacao = desativacao;
        this.preferencias = preferencias;
    }

    @GetMapping
    public PerfilResponse consultar(Authentication autenticacao) {
        return PerfilResponse.de(perfis.consultar(id(autenticacao)));
    }

    @GetMapping("/atleta")
    @PreAuthorize("hasRole('ATLETA')")
    public AtletaDetalhadoResponse consultarAtleta(Authentication autenticacao) {
        return AtletaDetalhadoResponse.de(
                perfis.consultarAtleta(id(autenticacao)), preferencias.consultar(id(autenticacao)));
    }

    @GetMapping("/proprietario")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public ProprietarioDetalhadoResponse consultarProprietario(Authentication autenticacao) {
        return ProprietarioDetalhadoResponse.de(perfis.consultarProprietario(id(autenticacao)));
    }

    @PutMapping("/atleta")
    @PreAuthorize("hasRole('ATLETA')")
    public AtletaDetalhadoResponse atualizarAtleta(
            Authentication autenticacao, @Valid @RequestBody AtualizarAtletaRequest dados) {
        return AtletaDetalhadoResponse.de(
                perfis.atualizarAtleta(id(autenticacao), dados.paraDominio()),
                preferencias.consultar(id(autenticacao)));
    }

    @PutMapping("/proprietario")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public ProprietarioDetalhadoResponse atualizarProprietario(
            Authentication autenticacao, @Valid @RequestBody AtualizarProprietarioRequest dados) {
        return ProprietarioDetalhadoResponse.de(
                perfis.atualizarProprietario(id(autenticacao), dados.paraDominio()));
    }

    @DeleteMapping("/atleta")
    @PreAuthorize("hasRole('ATLETA')")
    public DesativacaoPerfilResponse desativarAtleta(
            Authentication autenticacao, @RequestParam @PositiveOrZero long versao) {
        return DesativacaoPerfilResponse.de(desativacao.desativarAtleta(id(autenticacao), versao));
    }

    @DeleteMapping("/proprietario")
    @PreAuthorize("hasRole('PROPRIETARIO')")
    public DesativacaoPerfilResponse desativarProprietario(
            Authentication autenticacao, @RequestParam @PositiveOrZero long versao) {
        return DesativacaoPerfilResponse.de(
                desativacao.desativarProprietario(id(autenticacao), versao));
    }

    @PostMapping("/proprietario")
    @ResponseStatus(HttpStatus.CREATED)
    public CadastroResponse adicionarProprietario(
            Authentication autenticacao, @Valid @RequestBody AdicionarProprietarioRequest dados) {
        return CadastroResponse.de(
                perfis.adicionarProprietario(id(autenticacao), dados.paraDominio()));
    }

    @PostMapping("/atleta")
    @ResponseStatus(HttpStatus.CREATED)
    public CadastroResponse adicionarAtleta(
            Authentication autenticacao, @Valid @RequestBody AdicionarAtletaRequest dados) {
        return CadastroResponse.de(perfis.adicionarAtleta(id(autenticacao), dados.paraDominio()));
    }
}
