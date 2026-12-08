package com.Juppi.serve.identidade.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.DesativarArenasDoProprietario;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.ConsultarPendenciasPerfil;
import com.Juppi.serve.identidade.dominio.DesativacaoPerfil;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.RegistrarAuditoriaPerfil;
import com.Juppi.serve.identidade.dominio.RepositorioContas;
import com.Juppi.serve.identidade.dominio.RepositorioPerfis;
import com.Juppi.serve.identidade.dominio.RevogarSessoesDoUsuario;
import com.Juppi.serve.identidade.dominio.TipoAcaoPerfil;

import java.util.List;
import java.util.UUID;

/** Coordena o encerramento do perfil e seus efeitos em uma única transação. */
public final class ServicoDesativacaoPerfis implements DesativarPerfis {
    private final RepositorioPerfis perfis;
    private final RepositorioContas contas;
    private final ConsultarPendenciasPerfil pendencias;
    private final RevogarSessoesDoUsuario sessoes;
    private final RegistrarAuditoriaPerfil auditoria;
    private final DesativarArenasDoProprietario arenas;
    private final UnidadeDeTrabalho transacoes;

    public ServicoDesativacaoPerfis(
            RepositorioPerfis perfis,
            RepositorioContas contas,
            ConsultarPendenciasPerfil pendencias,
            RevogarSessoesDoUsuario sessoes,
            RegistrarAuditoriaPerfil auditoria,
            DesativarArenasDoProprietario arenas,
            UnidadeDeTrabalho transacoes) {
        this.perfis = perfis;
        this.contas = contas;
        this.pendencias = pendencias;
        this.sessoes = sessoes;
        this.auditoria = auditoria;
        this.arenas = arenas;
        this.transacoes = transacoes;
    }

    @Override
    public DesativacaoPerfil desativarAtleta(UUID usuario, long versao) {
        return desativarPerfil(usuario, PapelUsuario.ATLETA, versao);
    }

    @Override
    public DesativacaoPerfil desativarProprietario(UUID usuario, long versao) {
        return desativarPerfil(usuario, PapelUsuario.PROPRIETARIO, versao);
    }

    private DesativacaoPerfil desativarPerfil(UUID usuario, PapelUsuario perfil, long versao) {
        exigir(versao >= 0, ENTRADA_INVALIDA, "Informe uma versão válida do perfil.");
        return transacoes.executar(() -> {
            if (!contas.bloquearContaAtiva(usuario)) throw FalhaNegocio.naoEncontrado("Conta");
            long versaoAtual = consultarVersao(usuario, perfil);
            exigir(
                    versaoAtual == versao,
                    CONFLITO,
                    "O perfil mudou. Consulte os dados novamente antes de alterar.");
            exigir(
                    !pendencias.possuiPendencias(usuario, perfil),
                    CONFLITO,
                    "Resolva as reservas futuras/em andamento e as obrigações financeiras antes de"
                            + " desativar este perfil.");
            exigir(
                    perfis.desativarPerfil(usuario, perfil, versao),
                    CONFLITO,
                    "O perfil mudou. Consulte os dados novamente.");
            contas.removerPapel(usuario, perfil);
            if (perfil == PapelUsuario.PROPRIETARIO) arenas.desativar(usuario);
            var papeisRestantes = contas.consultarPapeis(usuario);
            contas.desativarContaSemPapeis(usuario);
            sessoes.revogarPorDesativacaoPerfil(usuario);
            auditoria.registrar(usuario, perfil, TipoAcaoPerfil.DESATIVACAO, List.of("situacao"));
            return new DesativacaoPerfil(perfil, papeisRestantes.isEmpty(), papeisRestantes);
        });
    }

    private long consultarVersao(UUID usuario, PapelUsuario perfil) {
        return switch (perfil) {
            case ATLETA ->
                    perfis.buscarAtleta(usuario)
                            .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de atleta"))
                            .versao();
            case PROPRIETARIO ->
                    perfis.buscarProprietario(usuario)
                            .orElseThrow(() -> FalhaNegocio.naoEncontrado("Perfil de proprietário"))
                            .versao();
            default -> throw new IllegalArgumentException("Perfil não permitido nesta operação.");
        };
    }
}
