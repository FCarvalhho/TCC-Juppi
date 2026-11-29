package com.Juppi.serve.identidade.api;

import com.Juppi.serve.identidade.api.dto.*;
import com.Juppi.serve.identidade.aplicacao.RecuperarSenha;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/autenticacao")
public class RecuperacaoSenhaController {
    private final RecuperarSenha recuperacao;

    public RecuperacaoSenhaController(RecuperarSenha recuperacao) {
        this.recuperacao = recuperacao;
    }

    @PostMapping("/recuperar-senha")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public RecuperacaoSolicitadaResponse solicitar(
            @Valid @RequestBody SolicitarRecuperacaoRequest dados) {
        recuperacao.solicitar(dados.email());
        return RecuperacaoSolicitadaResponse.generica();
    }

    @PostMapping("/redefinir-senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void redefinir(@Valid @RequestBody RedefinirSenhaRequest dados) {
        recuperacao.redefinir(dados.token(), dados.senha());
    }
}
