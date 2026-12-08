package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.*;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;

import java.time.ZoneId;
import java.util.*;

public final class ServicoGestaoArenas implements GerenciarArenas {
    private final RepositorioArenas arenas;
    private final RepositorioIdentidade identidade;
    private final AutorizacaoCatalogo autorizacao;
    private final UnidadeDeTrabalho transacoes;
    private final PoliticaCatalogo politica;
    private final ConsultarPendenciasCatalogo pendencias;
    private final RegistrarAuditoriaCatalogo auditoria;

    public ServicoGestaoArenas(
            RepositorioArenas arenas,
            RepositorioIdentidade identidade,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            PoliticaCatalogo politica,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria) {
        this.arenas = arenas;
        this.identidade = identidade;
        this.autorizacao = autorizacao;
        this.transacoes = transacoes;
        this.politica = politica;
        this.pendencias = pendencias;
        this.auditoria = auditoria;
    }

    @Override
    public List<Arena> listar(UUID usuario) {
        return arenas.listarDoProprietario(usuario);
    }

    @Override
    public Arena consultar(UUID usuario, UUID arena) {
        return autorizacao.arenaDoUsuario(usuario, arena);
    }

    @Override
    public Arena criar(UUID usuario, DadosArena dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            exigir(
                    identidade.possuiProprietario(usuario),
                    ACESSO_NEGADO,
                    "Perfil de proprietário necessário.");
            var arena = arenas.criar(usuario, normalizados, ZoneId.of(normalizados.fusoHorario()));
            auditoria.registrar(
                    usuario,
                    TipoRecursoCatalogo.ARENA,
                    arena,
                    TipoAcaoCatalogo.CRIACAO,
                    List.of("cadastro"));
            return arenas.buscar(arena).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
        });
    }

    @Override
    public Arena atualizar(UUID usuario, UUID arena, DadosArena dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            var atual = autorizacao.bloquearArenaDoUsuario(usuario, arena);
            var campos = politica.camposAlterados(atual, normalizados);
            if (campos.isEmpty()) return atual;
            exigir(
                    !campos.contains("fusoHorario")
                            || !pendencias.possuiCompromissos(arena, null, null),
                    CONFLITO,
                    "O fuso não pode mudar enquanto houver compromissos existentes.");
            arenas.atualizar(
                    arena,
                    normalizados,
                    ZoneId.of(normalizados.fusoHorario()),
                    politica.exigeNovaAprovacao(campos));
            auditoria.registrar(
                    usuario,
                    TipoRecursoCatalogo.ARENA,
                    arena,
                    TipoAcaoCatalogo.ATUALIZACAO,
                    campos);
            return arenas.buscar(arena).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
        });
    }
}
