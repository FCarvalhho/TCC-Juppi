package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.GeradorToken;
import com.Juppi.serve.identidade.dominio.RepositorioSessoes;
import com.Juppi.serve.identidade.dominio.SessaoCriada;
import com.Juppi.serve.identidade.dominio.UsuarioAtivo;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public final class ServicoSessoes implements GerenciarSessoes {
    private final RepositorioSessoes sessoes;
    private final GeradorToken tokens;
    private final Clock relogio;
    private final Duration duracao;

    public ServicoSessoes(
            RepositorioSessoes sessoes, GeradorToken tokens, Clock relogio, Duration duracao) {
        if (duracao.isNegative() || duracao.isZero())
            throw new IllegalArgumentException("Duração de sessão inválida.");
        this.sessoes = sessoes;
        this.tokens = tokens;
        this.relogio = relogio;
        this.duracao = duracao;
    }

    @Override
    public SessaoCriada criar(UUID usuario) {
        String token = tokens.gerar();
        Instant expira = relogio.instant().plus(duracao);
        sessoes.criar(usuario, tokens.hash(token), expira);
        return new SessaoCriada(token, expira);
    }

    @Override
    public Optional<UsuarioAtivo> localizar(String token) {
        return tokens.formatoValido(token)
                ? sessoes.localizar(tokens.hash(token))
                : Optional.empty();
    }

    @Override
    public boolean revogar(UUID usuario, String token) {
        return tokens.formatoValido(token) && sessoes.revogar(usuario, tokens.hash(token));
    }
}
