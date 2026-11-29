package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.Juppi.serve.identidade.aplicacao.ServicoSessoes;
import com.Juppi.serve.identidade.dominio.RepositorioSessoes;
import com.Juppi.serve.identidade.infraestrutura.GeradorTokenSeguro;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

class ServicoSessoesTest {
    private final RepositorioSessoes repositorio = mock(RepositorioSessoes.class);
    private final GeradorTokenSeguro tokens = new GeradorTokenSeguro();
    private final Clock relogio =
            Clock.fixed(Instant.parse("2026-11-02T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void armazenaHashEmVezDoTokenBruto() {
        var servico = new ServicoSessoes(repositorio, tokens, relogio, Duration.ofHours(1));
        var id = UUID.randomUUID();
        var sessao = servico.criar(id);
        assertEquals(relogio.instant().plusSeconds(3600), sessao.expiraEm());
        verify(repositorio).criar(id, tokens.hash(sessao.token()), sessao.expiraEm());
        assertNotEquals(sessao.token(), tokens.hash(sessao.token()));
    }

    @Test
    void tokenInvalidoNaoConsultaBanco() {
        var servico = new ServicoSessoes(repositorio, tokens, relogio, Duration.ofHours(1));
        assertTrue(servico.localizar("token-invalido").isEmpty());
        verifyNoInteractions(repositorio);
    }

    @Test
    void tokensAleatoriosTemFormatoCorretoENaoSeRepetemNaAmostra() {
        Set<String> amostra = new HashSet<>();
        for (int i = 0; i < 200; i++) {
            String token = tokens.gerar();
            assertTrue(tokens.formatoValido(token));
            assertTrue(amostra.add(token));
        }
    }

    @Test
    void hashSegueVetorConhecidoSha256() {
        assertEquals(
                "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
                tokens.hash("abc"));
    }

    @Test
    void rejeitaSessaoSemDuracao() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new ServicoSessoes(repositorio, tokens, relogio, Duration.ZERO));
    }
}
