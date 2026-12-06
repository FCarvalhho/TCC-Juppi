package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.dominio.RegistrarAuditoriaCatalogo;
import com.Juppi.serve.catalogo.dominio.RepositorioFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoAcaoCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;
import com.Juppi.serve.catalogo.dominio.ValidarFotoCatalogo;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import java.util.List;
import java.util.UUID;

public final class ServicoFotosCatalogo implements GerenciarFotosCatalogo {
    private final RepositorioFotosCatalogo fotos;
    private final AutorizacaoCatalogo autorizacao;
    private final ValidarFotoCatalogo validacao;
    private final RegistrarAuditoriaCatalogo auditoria;
    private final UnidadeDeTrabalho transacoes;

    public ServicoFotosCatalogo(
            RepositorioFotosCatalogo fotos,
            AutorizacaoCatalogo autorizacao,
            ValidarFotoCatalogo validacao,
            RegistrarAuditoriaCatalogo auditoria,
            UnidadeDeTrabalho transacoes) {
        this.fotos = fotos;
        this.autorizacao = autorizacao;
        this.validacao = validacao;
        this.auditoria = auditoria;
        this.transacoes = transacoes;
    }

    @Override
    public FotoCatalogo consultarPublica(TipoRecursoCatalogo tipo, UUID recurso) {
        return fotos.buscarPublica(tipo, recurso)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Foto"));
    }

    @Override
    public FotoCatalogo consultarDoProprietario(
            UUID usuario, TipoRecursoCatalogo tipo, UUID recurso) {
        if (tipo == TipoRecursoCatalogo.ARENA) autorizacao.arenaDoUsuario(usuario, recurso);
        else autorizacao.quadraDoUsuario(usuario, recurso);
        return fotos.buscar(tipo, recurso).orElseThrow(() -> FalhaNegocio.naoEncontrado("Foto"));
    }

    @Override
    public long atualizar(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso, FotoCatalogo foto) {
        validacao.validar(foto);
        return transacoes.executar(() -> {
            bloquear(usuario, tipo, recurso);
            long versao = fotos.substituir(tipo, recurso, foto);
            auditar(usuario, tipo, recurso);
            return versao;
        });
    }

    @Override
    public void remover(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso) {
        transacoes.executar(() -> {
            bloquear(usuario, tipo, recurso);
            if (fotos.remover(tipo, recurso)) auditar(usuario, tipo, recurso);
            return null;
        });
    }

    private void bloquear(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso) {
        if (tipo == TipoRecursoCatalogo.ARENA) {
            autorizacao.bloquearArenaDoUsuario(usuario, recurso);
        } else {
            // Mesma ordem de travas das demais alterações do catálogo: arena, depois quadra.
            var quadra = autorizacao.quadraDoUsuario(usuario, recurso);
            autorizacao.bloquearArenaDoUsuario(usuario, quadra.arenaId());
            autorizacao.bloquearQuadraDoUsuario(usuario, recurso);
        }
    }

    private void auditar(UUID usuario, TipoRecursoCatalogo tipo, UUID recurso) {
        auditoria.registrar(
                usuario, tipo, recurso, TipoAcaoCatalogo.ATUALIZACAO, List.of("fotoPrincipal"));
    }
}
