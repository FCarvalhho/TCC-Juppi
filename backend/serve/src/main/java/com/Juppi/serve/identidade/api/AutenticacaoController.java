package com.Juppi.serve.identidade.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.comum.api.AtorAutenticado;
import com.Juppi.serve.identidade.api.dto.AcessoResponse;
import com.Juppi.serve.identidade.api.dto.CadastroAtletaRequest;
import com.Juppi.serve.identidade.api.dto.CadastroProprietarioRequest;
import com.Juppi.serve.identidade.api.dto.CadastroResponse;
import com.Juppi.serve.identidade.api.dto.LoginRequest;
import com.Juppi.serve.identidade.aplicacao.Autenticar;
import com.Juppi.serve.identidade.aplicacao.CadastrarUsuarios;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/autenticacao")
public class AutenticacaoController {
    private final Autenticar autenticacao;
    private final CadastrarUsuarios cadastros;

    public AutenticacaoController(Autenticar autenticacao, CadastrarUsuarios cadastros) {
        this.autenticacao = autenticacao;
        this.cadastros = cadastros;
    }

    @PostMapping("/cadastro-atleta")
    @ResponseStatus(HttpStatus.CREATED)
    public CadastroResponse cadastrarAtleta(@Valid @RequestBody CadastroAtletaRequest dados) {
        return CadastroResponse.de(cadastros.atleta(dados.email(), dados.senha(), dados.atleta()));
    }

    @PostMapping("/cadastro-proprietario")
    @ResponseStatus(HttpStatus.CREATED)
    public CadastroResponse cadastrarProprietario(
            @Valid @RequestBody CadastroProprietarioRequest dados) {
        return CadastroResponse.de(
                cadastros.proprietario(dados.email(), dados.senha(), dados.proprietario()));
    }

    @PostMapping("/login")
    public AcessoResponse login(@Valid @RequestBody LoginRequest dados) {
        return AcessoResponse.de(autenticacao.login(dados.email(), dados.senha()));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @SecurityRequirement(name = "bearerAuth")
    public void logout(Authentication a, @RequestHeader("Authorization") String token) {
        autenticacao.logout(id(a), AtorAutenticado.token(token));
    }
}
