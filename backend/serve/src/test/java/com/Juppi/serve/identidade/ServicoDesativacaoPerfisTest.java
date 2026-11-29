package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.Juppi.serve.catalogo.dominio.DesativarArenasDoProprietario;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.aplicacao.ServicoDesativacaoPerfis;
import com.Juppi.serve.identidade.dominio.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.*;
import java.util.function.Supplier;

class ServicoDesativacaoPerfisTest {
    final UUID usuario = UUID.randomUUID();
    final RepositorioPerfis perfis = mock(RepositorioPerfis.class);
    final RepositorioContas contas = mock(RepositorioContas.class);
    final ConsultarPendenciasPerfil pendencias = mock(ConsultarPendenciasPerfil.class);
    final RevogarSessoesDoUsuario sessoes = mock(RevogarSessoesDoUsuario.class);
    final RegistrarAuditoriaPerfil auditoria = mock(RegistrarAuditoriaPerfil.class);
    final DesativarArenasDoProprietario arenas = mock(DesativarArenasDoProprietario.class);
    final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    ServicoDesativacaoPerfis servico;

    @BeforeEach
    void preparar() {
        servico =
                new ServicoDesativacaoPerfis(
                        perfis, contas, pendencias, sessoes, auditoria, arenas, transacoes);
        when(contas.bloquearContaAtiva(usuario)).thenReturn(true);
        when(perfis.buscarAtleta(usuario))
                .thenReturn(
                        Optional.of(
                                new AtletaDetalhado(
                                        usuario,
                                        "Atleta",
                                        "12345678901",
                                        LocalDate.of(2000, 1, 1),
                                        3,
                                        null,
                                        null)));
        when(perfis.buscarProprietario(usuario))
                .thenReturn(
                        Optional.of(
                                new ProprietarioDetalhado(
                                        usuario,
                                        "Gestor",
                                        "Arena",
                                        TipoDocumento.CPF,
                                        "12345678901",
                                        null,
                                        SituacaoValidacao.APROVADA,
                                        null,
                                        3,
                                        null,
                                        null)));
    }

    @Test
    void pendenciasImpedemDesativacaoSemRevogarSessao() {
        when(pendencias.possuiPendencias(usuario, PapelUsuario.ATLETA)).thenReturn(true);
        assertThrows(FalhaNegocio.class, () -> servico.desativarAtleta(usuario, 3));
        verify(perfis, never()).desativarPerfil(any(), any(), anyLong());
        verify(contas, never()).removerPapel(any(), any());
        verifyNoInteractions(sessoes, auditoria, arenas);
    }

    @Test
    void preservaOutroPerfilERevogaSessoesAntigasSemDesativarArenas() {
        when(perfis.desativarPerfil(usuario, PapelUsuario.ATLETA, 3)).thenReturn(true);
        when(contas.consultarPapeis(usuario)).thenReturn(List.of(PapelUsuario.PROPRIETARIO));
        var resultado = servico.desativarAtleta(usuario, 3);
        assertFalse(resultado.contaDesativada());
        assertEquals(List.of(PapelUsuario.PROPRIETARIO), resultado.perfisRestantes());
        verify(sessoes).revogarPorDesativacaoPerfil(usuario);
        verifyNoInteractions(arenas);
    }

    @Test
    void ultimoPerfilEncerraConta() {
        when(perfis.desativarPerfil(usuario, PapelUsuario.ATLETA, 3)).thenReturn(true);
        when(contas.consultarPapeis(usuario)).thenReturn(List.of());
        assertTrue(servico.desativarAtleta(usuario, 3).contaDesativada());
        verify(contas).desativarContaSemPapeis(usuario);
    }

    @Test
    void proprietarioDesativaArenasAntesDeEncerrarContaERevogarSessoes() {
        when(perfis.desativarPerfil(usuario, PapelUsuario.PROPRIETARIO, 3)).thenReturn(true);
        when(contas.consultarPapeis(usuario)).thenReturn(List.of());
        servico.desativarProprietario(usuario, 3);
        var ordem = inOrder(contas, perfis, pendencias, arenas, sessoes, auditoria);
        ordem.verify(contas).bloquearContaAtiva(usuario);
        ordem.verify(perfis).buscarProprietario(usuario);
        ordem.verify(pendencias).possuiPendencias(usuario, PapelUsuario.PROPRIETARIO);
        ordem.verify(perfis).desativarPerfil(usuario, PapelUsuario.PROPRIETARIO, 3);
        ordem.verify(contas).removerPapel(usuario, PapelUsuario.PROPRIETARIO);
        ordem.verify(arenas).desativar(usuario);
        ordem.verify(contas).consultarPapeis(usuario);
        ordem.verify(contas).desativarContaSemPapeis(usuario);
        ordem.verify(sessoes).revogarPorDesativacaoPerfil(usuario);
        ordem.verify(auditoria)
                .registrar(
                        usuario,
                        PapelUsuario.PROPRIETARIO,
                        TipoAcaoPerfil.DESATIVACAO,
                        List.of("situacao"));
    }

    @Test
    void versaoAntigaImpedeDesativacaoAntesDeConsultarPendencias() {
        assertThrows(FalhaNegocio.class, () -> servico.desativarAtleta(usuario, 2));
        verify(perfis, never()).desativarPerfil(any(), any(), anyLong());
        verifyNoInteractions(pendencias, sessoes, auditoria, arenas);
    }

    @Test
    void concorrenciaNaPersistenciaImpedeDemaisEfeitosDaDesativacao() {
        when(perfis.desativarPerfil(usuario, PapelUsuario.ATLETA, 3)).thenReturn(false);
        assertThrows(FalhaNegocio.class, () -> servico.desativarAtleta(usuario, 3));
        verify(contas, never()).removerPapel(any(), any());
        verify(contas, never()).desativarContaSemPapeis(any());
        verifyNoInteractions(sessoes, auditoria, arenas);
    }
}
