package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.aplicacao.GerenciarSessoes;
import com.Juppi.serve.identidade.aplicacao.ServicoAutenticacao;
import com.Juppi.serve.identidade.dominio.CifradorSenha;
import com.Juppi.serve.identidade.dominio.Credencial;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.SessaoCriada;
import com.Juppi.serve.identidade.dominio.TipoEventoAutenticacao;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

class ServicoAutenticacaoTest {
    private final RepositorioIdentidade usuarios = mock(RepositorioIdentidade.class);
    private final GerenciarSessoes sessoes = mock(GerenciarSessoes.class);
    private final CifradorSenha senhas = mock(CifradorSenha.class);
    private final Clock relogio =
            Clock.fixed(Instant.parse("2026-11-02T12:00:00Z"), ZoneOffset.UTC);
    private final UUID id = UUID.randomUUID();
    private final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    private ServicoAutenticacao servico;

    @BeforeEach
    void preparar() {
        when(senhas.codificar(anyString())).thenReturn("hash-ficticio");
        servico =
                new ServicoAutenticacao(
                        usuarios,
                        sessoes,
                        senhas,
                        new PoliticaCadastro(relogio),
                        transacoes,
                        relogio);
    }

    @Test
    void persisteFalhaAntesDeRejeitarLogin() {
        when(usuarios.credencial("a@exemplo.com"))
                .thenReturn(
                        Optional.of(
                                new Credencial(id, "a@exemplo.com", "hash", true, null, false)));
        when(senhas.confere("errada", "hash")).thenReturn(false);
        var erro = assertThrows(FalhaNegocio.class, () -> servico.login("a@exemplo.com", "errada"));
        assertEquals(CodigoErro.CREDENCIAIS_INVALIDAS, erro.codigo());
        verify(usuarios).registrarFalha(id);
        verifyNoInteractions(sessoes);
    }

    @Test
    void emailInexistenteTambemVerificaHash() {
        when(usuarios.credencial("nao@exemplo.com")).thenReturn(Optional.empty());
        assertThrows(FalhaNegocio.class, () -> servico.login("nao@exemplo.com", "errada"));
        verify(senhas).confere("errada", "hash-ficticio");
        verify(usuarios).evento(null, TipoEventoAutenticacao.LOGIN_FALHA);
    }

    @Test
    void naoCriaSessaoParaContaBloqueada() {
        when(usuarios.credencial("a@exemplo.com"))
                .thenReturn(
                        Optional.of(
                                new Credencial(
                                        id,
                                        "a@exemplo.com",
                                        "hash",
                                        true,
                                        relogio.instant().plusSeconds(60),
                                        true)));
        assertThrows(FalhaNegocio.class, () -> servico.login("a@exemplo.com", "correta"));
        verifyNoInteractions(sessoes);
    }

    @Test
    void loginValidoRetornaPapeisEExpiracao() {
        when(usuarios.credencial("a@exemplo.com"))
                .thenReturn(
                        Optional.of(
                                new Credencial(id, "a@exemplo.com", "hash", true, null, false)));
        when(senhas.confere("correta", "hash")).thenReturn(true);
        when(usuarios.papeis(id)).thenReturn(List.of(PapelUsuario.ATLETA));
        when(sessoes.criar(id))
                .thenReturn(new SessaoCriada("token", relogio.instant().plusSeconds(3600)));
        var acesso = servico.login("A@EXEMPLO.COM", "correta");
        assertEquals(id, acesso.usuarioId());
        assertEquals("Bearer", acesso.tipoToken());
        assertEquals(List.of(PapelUsuario.ATLETA), acesso.papeis());
        verify(usuarios).registrarSucesso(id);
    }

    @Test
    void logoutRevogaSomenteASessaoInformada() {
        when(sessoes.revogar(id, "token")).thenReturn(true);
        servico.logout(id, "token");
        verify(sessoes).revogar(id, "token");
        verify(usuarios).evento(id, TipoEventoAutenticacao.LOGOUT);
    }
}
