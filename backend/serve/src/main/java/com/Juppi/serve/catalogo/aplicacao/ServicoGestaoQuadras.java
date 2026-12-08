package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.*;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import java.util.*;

public final class ServicoGestaoQuadras implements GerenciarQuadras {
    private final RepositorioQuadras quadras;
    private final AutorizacaoCatalogo autorizacao;
    private final UnidadeDeTrabalho transacoes;
    private final PoliticaCatalogo politica;
    private final ConsultarPendenciasCatalogo pendencias;
    private final RegistrarAuditoriaCatalogo auditoria;

    public ServicoGestaoQuadras(
            RepositorioQuadras quadras,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            PoliticaCatalogo politica,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria) {
        this.quadras = quadras;
        this.autorizacao = autorizacao;
        this.transacoes = transacoes;
        this.politica = politica;
        this.pendencias = pendencias;
        this.auditoria = auditoria;
    }

    @Override
    public List<QuadraGerenciada> listar(UUID usuario, UUID arena) {
        autorizacao.arenaDoUsuario(usuario, arena);
        return quadras.listarGestao(arena);
    }

    @Override
    public QuadraGerenciada consultar(UUID usuario, UUID quadra) {
        autorizacao.quadraDoUsuario(usuario, quadra);
        return obter(quadra);
    }

    @Override
    public QuadraGerenciada criar(UUID usuario, UUID arena, DadosQuadra dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            autorizacao.bloquearArenaDoUsuario(usuario, arena);
            validarModalidades(arena, normalizados);
            var quadra = quadras.criar(arena, normalizados);
            auditoria.registrar(
                    usuario,
                    TipoRecursoCatalogo.QUADRA,
                    quadra,
                    TipoAcaoCatalogo.CRIACAO,
                    List.of("cadastro"));
            return obter(quadra);
        });
    }

    @Override
    public QuadraGerenciada atualizar(UUID usuario, UUID quadra, DadosQuadra dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            var contexto = autorizacao.quadraDoUsuario(usuario, quadra);
            autorizacao.bloquearArenaDoUsuario(usuario, contexto.arenaId());
            var atual = consultar(usuario, quadra);
            validarModalidades(contexto.arenaId(), normalizados);
            for (var modalidade : atual.modalidades()) {
                exigir(
                        normalizados.esporteIds().contains(modalidade.id())
                                || !pendencias.possuiCompromissos(
                                        atual.arenaId(), quadra, modalidade.id()),
                        CONFLITO,
                        "A modalidade não pode ser removida enquanto houver compromissos que a"
                                + " utilizem.");
            }
            var campos = politica.camposAlterados(atual, normalizados);
            if (campos.isEmpty()) return atual;
            quadras.atualizar(quadra, normalizados);
            auditoria.registrar(
                    usuario,
                    TipoRecursoCatalogo.QUADRA,
                    quadra,
                    TipoAcaoCatalogo.ATUALIZACAO,
                    campos);
            return obter(quadra);
        });
    }

    private QuadraGerenciada obter(UUID quadra) {
        return quadras.buscarGestao(quadra).orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
    }

    private void validarModalidades(UUID arena, DadosQuadra dados) {
        exigir(
                dados.esporteIds().stream()
                        .allMatch(esporte -> quadras.modalidadePermitidaNaArena(arena, esporte)),
                ENTRADA_INVALIDA,
                "Modalidade não disponível para esta arena.");
    }
}
