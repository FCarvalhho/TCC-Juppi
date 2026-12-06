package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ServicoModalidades;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

class ServicoModalidadesTest {
    private final UUID usuario = UUID.randomUUID(), arena = UUID.randomUUID();
    private final RepositorioModalidades repositorio = mock(RepositorioModalidades.class);
    private final AutorizacaoCatalogo autorizacao = mock(AutorizacaoCatalogo.class);
    private final RegistrarAuditoriaModalidades auditoria =
            mock(RegistrarAuditoriaModalidades.class);
    private final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    private final ServicoModalidades servico =
            new ServicoModalidades(
                    repositorio, autorizacao, new PoliticaModalidades(), auditoria, transacoes);

    @Test
    void usuarioSemPapelAdministrativoNaoCadastraGlobal() {
        assertThrows(
                FalhaNegocio.class,
                () -> servico.cadastrarGlobal(usuario, new DadosModalidade("Padbol", null)));
        verify(repositorio, never()).criar(any(), any(), any());
        verifyNoInteractions(auditoria);
    }

    @Test
    void donoNaoCriaModalidadeNaArenaDeOutroUsuario() {
        when(autorizacao.bloquearArenaDoUsuario(usuario, arena))
                .thenThrow(FalhaNegocio.naoEncontrado("Arena"));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.disponibilizarNaArena(
                                usuario, arena, new DadosModalidade("Padbol", null)));
        verifyNoInteractions(repositorio, auditoria);
    }

    @Test
    void modalidadeGlobalExistenteNaoRecebeDescricaoDoProprietario() {
        var global =
                new Modalidade(
                        9, "Padbol", "Descrição administrativa", AbrangenciaModalidade.GLOBAL);
        when(repositorio.buscarPorNome("Padbol")).thenReturn(Optional.of(global));
        assertEquals(
                global,
                servico.disponibilizarNaArena(
                        usuario, arena, new DadosModalidade("Padbol", "Outra descrição")));
        verify(repositorio, never()).vincularArena(any(), anyInt(), any(), any());
        verify(repositorio, never()).tornarGlobal(anyInt(), any());
        verifyNoInteractions(auditoria);
    }

    @Test
    void repetirDisponibilizacaoLocalNaoDuplicaAuditoriaOuModalidade() {
        var local = new Modalidade(9, "Padbol", null, AbrangenciaModalidade.ARENA);
        when(repositorio.buscarPorNome("Padbol")).thenReturn(Optional.of(local));
        when(repositorio.buscarNaArena(arena, 9)).thenReturn(Optional.of(local));
        assertEquals(
                9,
                servico.disponibilizarNaArena(usuario, arena, new DadosModalidade("Padbol", null))
                        .id());
        verify(repositorio, never()).criar(any(), any(), any());
        verifyNoInteractions(auditoria);
    }

    @Test
    void administradorPromoveModalidadeLocalPreservandoIdentificador() {
        when(repositorio.administradorAtivo(usuario)).thenReturn(true);
        when(repositorio.buscarPorNome("Padbol"))
                .thenReturn(
                        Optional.of(
                                new Modalidade(9, "Padbol", null, AbrangenciaModalidade.ARENA)));
        when(repositorio.tornarGlobal(9, "Global"))
                .thenReturn(new Modalidade(9, "Padbol", "Global", AbrangenciaModalidade.GLOBAL));
        assertEquals(
                9, servico.cadastrarGlobal(usuario, new DadosModalidade("Padbol", "Global")).id());
        verify(repositorio, never()).criar(any(), any(), any());
        verify(auditoria).registrar(usuario, 9, null, TipoEventoModalidade.PROMOCAO_GLOBAL);
    }
}
