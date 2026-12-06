package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ServicoFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

class ServicoFotosCatalogoTest {
    private final UUID usuario = UUID.randomUUID();
    private final UUID arena = UUID.randomUUID();
    private final RepositorioFotosCatalogo fotos = mock(RepositorioFotosCatalogo.class);
    private final AutorizacaoCatalogo autorizacao = mock(AutorizacaoCatalogo.class);
    private final ValidarFotoCatalogo validacao = mock(ValidarFotoCatalogo.class);
    private final RegistrarAuditoriaCatalogo auditoria = mock(RegistrarAuditoriaCatalogo.class);
    private final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    private final ServicoFotosCatalogo servico =
            new ServicoFotosCatalogo(fotos, autorizacao, validacao, auditoria, transacoes);

    @Test
    void usuarioSemVinculoNaoSubstituiFotoNemGeraAuditoria() {
        when(autorizacao.bloquearArenaDoUsuario(usuario, arena))
                .thenThrow(FalhaNegocio.naoEncontrado("Arena"));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.atualizar(
                                usuario,
                                TipoRecursoCatalogo.ARENA,
                                arena,
                                new FotoCatalogo(new byte[] {1}, "image/png")));
        verifyNoInteractions(fotos, auditoria);
    }

    @Test
    void consultaPublicaNaoUsaConsultaPrivada() {
        when(fotos.buscarPublica(TipoRecursoCatalogo.ARENA, arena)).thenReturn(Optional.empty());
        assertThrows(
                FalhaNegocio.class,
                () -> servico.consultarPublica(TipoRecursoCatalogo.ARENA, arena));
        verify(fotos, never()).buscar(any(), any());
    }

    @Test
    void remocaoSemFotoPodeSerRepetidaSemAuditoriaDuplicada() {
        when(fotos.remover(TipoRecursoCatalogo.ARENA, arena)).thenReturn(false);
        servico.remover(usuario, TipoRecursoCatalogo.ARENA, arena);
        verifyNoInteractions(auditoria);
    }

    @Test
    void remocaoEfetivaRegistraResponsavelECampoAlterado() {
        when(fotos.remover(TipoRecursoCatalogo.ARENA, arena)).thenReturn(true);
        servico.remover(usuario, TipoRecursoCatalogo.ARENA, arena);
        verify(auditoria)
                .registrar(
                        usuario,
                        TipoRecursoCatalogo.ARENA,
                        arena,
                        TipoAcaoCatalogo.ATUALIZACAO,
                        List.of("fotoPrincipal"));
    }
}
