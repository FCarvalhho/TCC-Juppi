package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import java.util.*;

public final class ServicoCicloCatalogo implements GerenciarCicloCatalogo {
    private final RepositorioArenas arenas;
    private final RepositorioQuadras quadras;
    private final AutorizacaoCatalogo autorizacao;
    private final ConsultarPendenciasCatalogo pendencias;
    private final RegistrarAuditoriaCatalogo auditoria;
    private final UnidadeDeTrabalho transacoes;

    public ServicoCicloCatalogo(
            RepositorioArenas arenas,
            RepositorioQuadras quadras,
            AutorizacaoCatalogo autorizacao,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria,
            UnidadeDeTrabalho transacoes) {
        this.arenas = arenas;
        this.quadras = quadras;
        this.autorizacao = autorizacao;
        this.pendencias = pendencias;
        this.auditoria = auditoria;
        this.transacoes = transacoes;
    }

    @Override
    public void pausarArena(UUID usuario, UUID arena) {
        alterarArena(usuario, arena, false);
    }

    @Override
    public void reativarArena(UUID usuario, UUID arena) {
        alterarArena(usuario, arena, true);
    }

    @Override
    public void pausarQuadra(UUID usuario, UUID quadra) {
        alterarQuadra(usuario, quadra, false);
    }

    @Override
    public void reativarQuadra(UUID usuario, UUID quadra) {
        alterarQuadra(usuario, quadra, true);
    }

    private void alterarArena(UUID usuario, UUID arena, boolean ativa) {
        transacoes.executar(() -> {
            var atual = autorizacao.bloquearArenaDoUsuario(usuario, arena);
            if (atual.ativa() == ativa) return null;
            if (!ativa) conferirPendencias(arena, null);
            arenas.alterarAtividade(arena, ativa);
            auditar(
                    usuario,
                    TipoRecursoCatalogo.ARENA,
                    arena,
                    ativa ? TipoAcaoCatalogo.REATIVACAO : TipoAcaoCatalogo.PAUSA);
            return null;
        });
    }

    private void alterarQuadra(UUID usuario, UUID quadra, boolean ativa) {
        transacoes.executar(() -> {
            var atual = bloquearQuadra(usuario, quadra);
            if (atual.ativa() == ativa) return null;
            if (!ativa) conferirPendencias(atual.arenaId(), quadra);
            quadras.alterarAtividade(quadra, ativa);
            auditar(
                    usuario,
                    TipoRecursoCatalogo.QUADRA,
                    quadra,
                    ativa ? TipoAcaoCatalogo.REATIVACAO : TipoAcaoCatalogo.PAUSA);
            return null;
        });
    }

    @Override
    public void excluirArena(UUID usuario, UUID arena) {
        transacoes.executar(() -> {
            autorizacao.bloquearArenaDoUsuario(usuario, arena);
            conferirPendencias(arena, null);
            var relacionadas = quadras.listarGestao(arena);
            arenas.excluir(arena);
            for (var quadra : relacionadas) {
                quadras.excluir(quadra.id());
                auditar(
                        usuario,
                        TipoRecursoCatalogo.QUADRA,
                        quadra.id(),
                        TipoAcaoCatalogo.EXCLUSAO);
            }
            auditar(usuario, TipoRecursoCatalogo.ARENA, arena, TipoAcaoCatalogo.EXCLUSAO);
            return null;
        });
    }

    @Override
    public void excluirQuadra(UUID usuario, UUID quadra) {
        transacoes.executar(() -> {
            var atual = bloquearQuadra(usuario, quadra);
            conferirPendencias(atual.arenaId(), quadra);
            quadras.excluir(quadra);
            auditar(usuario, TipoRecursoCatalogo.QUADRA, quadra, TipoAcaoCatalogo.EXCLUSAO);
            return null;
        });
    }

    private QuadraGerenciada bloquearQuadra(UUID usuario, UUID quadra) {
        var contexto = autorizacao.quadraDoUsuario(usuario, quadra);
        autorizacao.bloquearArenaDoUsuario(usuario, contexto.arenaId());
        autorizacao.quadraDoUsuario(usuario, quadra);
        return quadras.buscarGestao(quadra).orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
    }

    private void conferirPendencias(UUID arena, UUID quadra) {
        exigir(
                !pendencias.possuiPendencias(arena, quadra),
                CONFLITO,
                "Resolva as reservas e pendências financeiras antes de pausar ou excluir.");
    }

    private void auditar(
            UUID usuario, TipoRecursoCatalogo tipo, UUID recurso, TipoAcaoCatalogo acao) {
        auditoria.registrar(usuario, tipo, recurso, acao, List.of("situacao"));
    }
}
