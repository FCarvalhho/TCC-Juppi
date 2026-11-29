package com.Juppi.serve.identidade.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.*;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.*;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

public final class ServicoPreferenciasAtleta implements GerenciarPreferenciasAtleta {
    private final RepositorioPreferenciasAtleta preferencias;
    private final RepositorioPerfis perfis;
    private final RepositorioContas contas;
    private final ValidarModalidadesInteresse modalidades;
    private final RegistrarAuditoriaPerfil auditoria;
    private final UnidadeDeTrabalho transacoes;

    public ServicoPreferenciasAtleta(
            RepositorioPreferenciasAtleta preferencias,
            RepositorioPerfis perfis,
            RepositorioContas contas,
            ValidarModalidadesInteresse modalidades,
            RegistrarAuditoriaPerfil auditoria,
            UnidadeDeTrabalho transacoes) {
        this.preferencias = preferencias;
        this.perfis = perfis;
        this.contas = contas;
        this.modalidades = modalidades;
        this.auditoria = auditoria;
        this.transacoes = transacoes;
    }

    @Override
    public PreferenciasAtleta consultar(UUID usuario) {
        return preferencias
                .consultar(usuario)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de atleta"));
    }

    @Override
    public FotoAtleta foto(UUID usuario) {
        consultar(usuario);
        return preferencias.foto(usuario).orElseThrow(() -> FalhaNegocio.naoEncontrado("Foto"));
    }

    @Override
    public void atualizarInteresses(UUID usuario, List<Integer> esportes, long versao) {
        exigir(
                esportes != null
                        && esportes.size() <= 30
                        && esportes.stream().allMatch(x -> x != null && x > 0)
                        && new HashSet<>(esportes).size() == esportes.size(),
                ENTRADA_INVALIDA,
                "Modalidades inválidas.");
        var ordenados = esportes.stream().sorted().toList();
        transacoes.executar(() -> {
            bloquear(usuario, versao);
            exigir(modalidades.existem(ordenados), ENTRADA_INVALIDA, "Modalidade não cadastrada.");
            if (!consultar(usuario).esporteIds().equals(ordenados)) {
                preferencias.substituirInteresses(usuario, ordenados);
                auditoria.registrar(
                        usuario,
                        PapelUsuario.ATLETA,
                        TipoAcaoPerfil.ATUALIZACAO,
                        List.of("esporteIds"));
            }
            return null;
        });
    }

    @Override
    public void atualizarFoto(UUID usuario, FotoAtleta foto, long versao) {
        exigir(
                foto != null && foto.conteudo().length > 0 && foto.conteudo().length <= 2097152,
                ENTRADA_INVALIDA,
                "A foto deve ter até 2 MB.");
        byte[] dados = foto.conteudo();
        boolean png =
                dados.length >= 8
                        && dados[0] == (byte) 137
                        && dados[1] == 80
                        && dados[2] == 78
                        && dados[3] == 71
                        && dados[4] == 13
                        && dados[5] == 10
                        && dados[6] == 26
                        && dados[7] == 10;
        boolean jpeg =
                dados.length >= 3
                        && dados[0] == (byte) 255
                        && dados[1] == (byte) 216
                        && dados[2] == (byte) 255;
        exigir(
                (png && "image/png".equals(foto.tipo()))
                        || (jpeg && "image/jpeg".equals(foto.tipo())),
                ENTRADA_INVALIDA,
                "Use foto PNG ou JPEG válida.");
        transacoes.executar(() -> {
            bloquear(usuario, versao);
            preferencias.substituirFoto(usuario, foto);
            auditoria.registrar(
                    usuario, PapelUsuario.ATLETA, TipoAcaoPerfil.ATUALIZACAO, List.of("fotoUrl"));
            return null;
        });
    }

    @Override
    public void removerFoto(UUID usuario, long versao) {
        transacoes.executar(() -> {
            bloquear(usuario, versao);
            if (consultar(usuario).fotoUrl() != null) {
                preferencias.substituirFoto(usuario, null);
                auditoria.registrar(
                        usuario,
                        PapelUsuario.ATLETA,
                        TipoAcaoPerfil.ATUALIZACAO,
                        List.of("fotoUrl"));
            }
            return null;
        });
    }

    private void bloquear(UUID usuario, long versao) {
        exigir(versao >= 0, ENTRADA_INVALIDA, "Informe a versão do perfil.");
        if (!contas.bloquearContaAtiva(usuario)) throw FalhaNegocio.naoEncontrado("Conta");
        var atual =
                perfis.buscarAtleta(usuario)
                        .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de atleta"));
        exigir(atual.versao() == versao, CONFLITO, "O perfil mudou. Consulte os dados novamente.");
    }
}
