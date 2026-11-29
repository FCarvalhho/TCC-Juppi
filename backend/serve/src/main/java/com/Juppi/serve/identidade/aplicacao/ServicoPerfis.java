package com.Juppi.serve.identidade.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.AtletaDetalhado;
import com.Juppi.serve.identidade.dominio.AtualizacaoAtleta;
import com.Juppi.serve.identidade.dominio.AtualizacaoProprietario;
import com.Juppi.serve.identidade.dominio.CadastroCriado;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.Perfil;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.PoliticaPerfis;
import com.Juppi.serve.identidade.dominio.ProprietarioDetalhado;
import com.Juppi.serve.identidade.dominio.RegistrarAuditoriaPerfil;
import com.Juppi.serve.identidade.dominio.RepositorioContas;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.RepositorioPerfis;
import com.Juppi.serve.identidade.dominio.TipoAcaoPerfil;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public final class ServicoPerfis implements GerenciarPerfis {
    private final RepositorioIdentidade usuarios;
    private final RepositorioPerfis perfis;
    private final RepositorioContas contas;
    private final RegistrarAuditoriaPerfil auditoria;
    private final PoliticaCadastro politicaCadastro;
    private final UnidadeDeTrabalho transacoes;
    private final PoliticaPerfis politicaEdicao;

    public ServicoPerfis(
            RepositorioIdentidade usuarios,
            RepositorioPerfis perfis,
            RepositorioContas contas,
            RegistrarAuditoriaPerfil auditoria,
            PoliticaCadastro politicaCadastro,
            PoliticaPerfis politicaEdicao,
            UnidadeDeTrabalho transacoes) {
        this.usuarios = usuarios;
        this.perfis = perfis;
        this.contas = contas;
        this.auditoria = auditoria;
        this.politicaCadastro = politicaCadastro;
        this.politicaEdicao = politicaEdicao;
        this.transacoes = transacoes;
    }

    @Override
    public Perfil consultar(UUID usuario) {
        return usuarios.perfil(usuario).orElseThrow(() -> FalhaNegocio.naoEncontrado("Conta"));
    }

    @Override
    public AtletaDetalhado consultarAtleta(UUID usuario) {
        return perfis.buscarAtleta(usuario)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de atleta"));
    }

    @Override
    public ProprietarioDetalhado consultarProprietario(UUID usuario) {
        return perfis.buscarProprietario(usuario)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de proprietário"));
    }

    @Override
    public CadastroCriado adicionarAtleta(UUID usuario, DadosAtleta dados) {
        politicaCadastro.validarAtleta(dados);
        return transacoes.executar(() -> {
            bloquearContaAtiva(usuario);
            usuarios.adicionarAtleta(usuario, dados);
            return new CadastroCriado(usuario, usuarios.papeis(usuario));
        });
    }

    @Override
    public CadastroCriado adicionarProprietario(UUID usuario, DadosProprietario dados) {
        politicaCadastro.validarProprietario(dados);
        return transacoes.executar(() -> {
            bloquearContaAtiva(usuario);
            usuarios.adicionarProprietario(usuario, dados);
            return new CadastroCriado(usuario, usuarios.papeis(usuario));
        });
    }

    @Override
    public AtletaDetalhado atualizarAtleta(UUID usuario, AtualizacaoAtleta dados) {
        var dadosNormalizados = politicaEdicao.normalizar(dados);
        return transacoes.executar(() -> {
            bloquearContaAtiva(usuario);
            var perfilAtual = consultarAtleta(usuario);
            conferirVersao(perfilAtual.versao(), dadosNormalizados.versao());
            if (perfilAtual.nomeCompleto().equals(dadosNormalizados.nomeCompleto()))
                return perfilAtual;
            exigir(
                    perfis.atualizarAtleta(usuario, dadosNormalizados),
                    CONFLITO,
                    "O perfil mudou. Consulte os dados novamente.");
            auditoria.registrar(
                    usuario,
                    PapelUsuario.ATLETA,
                    TipoAcaoPerfil.ATUALIZACAO,
                    List.of("nomeCompleto"));
            return consultarAtleta(usuario);
        });
    }

    @Override
    public ProprietarioDetalhado atualizarProprietario(
            UUID usuario, AtualizacaoProprietario dados) {
        var dadosNormalizados = politicaEdicao.normalizar(dados);
        return transacoes.executar(() -> {
            bloquearContaAtiva(usuario);
            var perfilAtual = consultarProprietario(usuario);
            conferirVersao(perfilAtual.versao(), dadosNormalizados.versao());
            boolean mudouRazaoSocial =
                    !perfilAtual.razaoSocial().equals(dadosNormalizados.razaoSocial());
            List<String> camposAlterados = new ArrayList<>();
            if (mudouRazaoSocial) camposAlterados.add("razaoSocial");
            if (!Objects.equals(perfilAtual.nomeFantasia(), dadosNormalizados.nomeFantasia()))
                camposAlterados.add("nomeFantasia");
            if (!Objects.equals(perfilAtual.telefone(), dadosNormalizados.telefone()))
                camposAlterados.add("telefone");
            if (camposAlterados.isEmpty()) return perfilAtual;
            exigir(
                    perfis.atualizarProprietario(usuario, dadosNormalizados, mudouRazaoSocial),
                    CONFLITO,
                    "O perfil mudou. Consulte os dados novamente.");
            auditoria.registrar(
                    usuario,
                    PapelUsuario.PROPRIETARIO,
                    TipoAcaoPerfil.ATUALIZACAO,
                    camposAlterados);
            return consultarProprietario(usuario);
        });
    }

    private void bloquearContaAtiva(UUID usuario) {
        if (!contas.bloquearContaAtiva(usuario)) throw FalhaNegocio.naoEncontrado("Conta");
    }

    private static void conferirVersao(long versaoAtual, long versaoInformada) {
        exigir(
                versaoAtual == versaoInformada,
                CONFLITO,
                "O perfil mudou. Consulte os dados novamente antes de alterar.");
    }
}
