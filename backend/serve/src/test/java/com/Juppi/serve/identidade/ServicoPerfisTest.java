package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.Juppi.serve.comum.dominio.*;
import com.Juppi.serve.identidade.aplicacao.ServicoPerfis;
import com.Juppi.serve.identidade.dominio.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.*;
import java.util.*;
import java.util.function.Supplier;

class ServicoPerfisTest {
    final UUID usuario = UUID.randomUUID();
    final RepositorioIdentidade usuarios = mock(RepositorioIdentidade.class);
    final RepositorioContas contas = mock(RepositorioContas.class);
    final RegistrarAuditoriaPerfil auditoria = mock(RegistrarAuditoriaPerfil.class);
    final RepositorioPerfis perfis = mock(RepositorioPerfis.class);
    final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    ServicoPerfis servico;

    @BeforeEach
    void preparar() {
        servico =
                new ServicoPerfis(
                        usuarios,
                        perfis,
                        contas,
                        auditoria,
                        new PoliticaCadastro(Clock.systemUTC()),
                        new PoliticaPerfis(),
                        transacoes);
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
                                        "Fantasia",
                                        TipoDocumento.CPF,
                                        "12345678901",
                                        "11999999999",
                                        SituacaoValidacao.APROVADA,
                                        null,
                                        3,
                                        null,
                                        null)));
    }

    @Test
    void versaoDesatualizadaNaoAtualizaOuRegistraEvento() {
        assertThrows(
                FalhaNegocio.class,
                () -> servico.atualizarAtleta(usuario, new AtualizacaoAtleta("Novo", 2)));
        verify(perfis, never()).atualizarAtleta(any(), any());
        verify(auditoria, never()).registrar(any(), any(), any(), any());
    }

    @Test
    void repetirDadosSemMudancaNaoReescrevePerfil() {
        servico.atualizarAtleta(usuario, new AtualizacaoAtleta(" Atleta ", 3));
        verify(perfis, never()).atualizarAtleta(any(), any());
    }

    @Test
    void alteraSomenteNomeDoAtletaComAuditoriaDeCampo() {
        when(perfis.atualizarAtleta(eq(usuario), any())).thenReturn(true);
        servico.atualizarAtleta(usuario, new AtualizacaoAtleta("Atleta novo", 3));
        verify(auditoria)
                .registrar(
                        usuario,
                        PapelUsuario.ATLETA,
                        TipoAcaoPerfil.ATUALIZACAO,
                        List.of("nomeCompleto"));
    }

    @Test
    void trocaDeRazaoSocialExigeNovaAprovacao() {
        var dados = new AtualizacaoProprietario("Outro gestor", "Fantasia", "11999999999", 3);
        when(perfis.atualizarProprietario(usuario, dados, true)).thenReturn(true);
        servico.atualizarProprietario(usuario, dados);
        verify(perfis).atualizarProprietario(usuario, dados, true);
    }

    @Test
    void trocaSomenteContatoMantemAprovacao() {
        var dados = new AtualizacaoProprietario("Gestor", "Nova fantasia", null, 3);
        when(perfis.atualizarProprietario(usuario, dados, false)).thenReturn(true);
        servico.atualizarProprietario(usuario, dados);
        verify(perfis).atualizarProprietario(usuario, dados, false);
    }

    @Test
    void concorrenciaDetectadaNaAtualizacaoNaoGeraAuditoria() {
        when(perfis.atualizarAtleta(eq(usuario), any())).thenReturn(false);
        assertThrows(
                FalhaNegocio.class,
                () -> servico.atualizarAtleta(usuario, new AtualizacaoAtleta("Novo", 3)));
        verify(auditoria, never()).registrar(any(), any(), any(), any());
    }
}
