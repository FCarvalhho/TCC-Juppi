package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ACESSO_NEGADO;
import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import java.util.List;
import java.util.UUID;

public final class ServicoModalidades implements GerenciarModalidades {
    private final RepositorioModalidades modalidades;
    private final AutorizacaoCatalogo autorizacao;
    private final PoliticaModalidades politica;
    private final RegistrarAuditoriaModalidades auditoria;
    private final UnidadeDeTrabalho transacoes;

    public ServicoModalidades(
            RepositorioModalidades modalidades,
            AutorizacaoCatalogo autorizacao,
            PoliticaModalidades politica,
            RegistrarAuditoriaModalidades auditoria,
            UnidadeDeTrabalho transacoes) {
        this.modalidades = modalidades;
        this.autorizacao = autorizacao;
        this.politica = politica;
        this.auditoria = auditoria;
        this.transacoes = transacoes;
    }

    @Override
    public Modalidade cadastrarGlobal(UUID administrador, DadosModalidade dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            exigirAdministrador(administrador);
            modalidades.bloquearNome(normalizados.nome());
            var existente = modalidades.buscarPorNome(normalizados.nome());
            if (existente.isPresent()) {
                var atual = existente.get();
                exigir(
                        atual.abrangencia() != AbrangenciaModalidade.GLOBAL,
                        CONFLITO,
                        "Modalidade global já cadastrada.");
                var global = modalidades.tornarGlobal(atual.id(), normalizados.descricao());
                auditoria.registrar(
                        administrador, global.id(), null, TipoEventoModalidade.PROMOCAO_GLOBAL);
                return global;
            }
            var criada =
                    modalidades.criar(normalizados, administrador, AbrangenciaModalidade.GLOBAL);
            auditoria.registrar(
                    administrador, criada.id(), null, TipoEventoModalidade.CADASTRO_GLOBAL);
            return criada;
        });
    }

    @Override
    public Modalidade disponibilizarNaArena(UUID usuario, UUID arena, DadosModalidade dados) {
        var normalizados = politica.normalizar(dados);
        return transacoes.executar(() -> {
            autorizacao.bloquearArenaDoUsuario(usuario, arena);
            modalidades.bloquearNome(normalizados.nome());
            var modalidade =
                    modalidades
                            .buscarPorNome(normalizados.nome())
                            .orElseGet(() ->
                                    modalidades.criar(
                                            new DadosModalidade(normalizados.nome(), null),
                                            usuario,
                                            AbrangenciaModalidade.ARENA));
            if (modalidade.abrangencia() == AbrangenciaModalidade.GLOBAL) return modalidade;
            if (modalidades.vincularArena(
                    arena, modalidade.id(), normalizados.descricao(), usuario))
                auditoria.registrar(
                        usuario, modalidade.id(), arena, TipoEventoModalidade.VINCULO_ARENA);
            return modalidades
                    .buscarNaArena(arena, modalidade.id())
                    .orElseThrow(() -> FalhaNegocio.naoEncontrado("Modalidade da arena"));
        });
    }

    @Override
    public List<Modalidade> listarDaArena(UUID usuario, UUID arena, String nome, int pagina) {
        autorizacao.arenaDoUsuario(usuario, arena);
        return modalidades.listarDaArena(arena, politica.filtro(nome), new Paginacao(pagina));
    }

    @Override
    public List<Modalidade> listarPublicas(String nome, int pagina) {
        return modalidades.listarPublicas(politica.filtro(nome), new Paginacao(pagina));
    }

    @Override
    public List<Modalidade> listarAdministracao(UUID usuario, String nome, int pagina) {
        exigirAdministrador(usuario);
        return modalidades.listarTodas(politica.filtro(nome), new Paginacao(pagina));
    }

    private void exigirAdministrador(UUID usuario) {
        exigir(
                modalidades.administradorAtivo(usuario),
                ACESSO_NEGADO,
                "Somente um administrador ativo pode administrar modalidades globais.");
    }
}
